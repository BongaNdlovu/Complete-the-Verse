package app.completetheverse.core.save

import app.completetheverse.core.characters.Scholars
import app.completetheverse.core.mergesave.MergeSave
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonObject

/** One save blob. Guest and signed-in share `ctv_save_v3`. */
typealias SaveBlob = JsonObject

object SaveJson {
    val json: Json = Json {
        encodeDefaults = true
        ignoreUnknownKeys = true
        isLenient = true
        prettyPrint = false
    }
}

object Save {
    const val SAVE_KEY = "ctv_save_v3"
    const val BROKEN_KEY = "ctv_save_v3_broken"

    val DEFAULT: SaveBlob = defaultSave()

    fun stringify(save: SaveBlob): String = SaveJson.json.encodeToString(JsonObject.serializer(), save)

    fun parse(raw: String): SaveBlob = SaveJson.json.parseToJsonElement(raw).jsonObject

    fun clone(save: SaveBlob): SaveBlob = parse(stringify(save))

    /**
     * Union an in-memory snapshot with the latest disk blob (and an optional
     * extra, e.g. a cloud pull). Overlay SRS/run stats last-writer-wins vs **disk**
     * only so a just-graded local write beats stale disk; a cloud [extra] then
     * uses [MergeSave.merge] / `mergeSrs` with no second overlay.
     */
    fun combineLocalSnapshots(memory: SaveBlob?, disk: SaveBlob, extra: SaveBlob? = null): SaveBlob {
        val local = if (memory == null) {
            disk
        } else {
            overlaySuccessorLocal(MergeSave.merge(memory, disk), memory)
        }
        if (extra == null) return local
        return MergeSave.merge(local, extra)
    }

    /** Same-verse cards in the successor blob win, including a local lapse. */
    fun overlaySuccessorSrs(base: SaveBlob, successor: SaveBlob): SaveBlob {
        val successorSrs = successor["srs"] as? JsonObject ?: return base
        val out = base.toMutableMap()
        if (translation(base) != translation(successor) || successorSrs.isEmpty()) {
            out["srs"] = successorSrs
            return JsonObject(out)
        }
        val srs = ((base["srs"] as? JsonObject)?.toMutableMap() ?: mutableMapOf())
        srs.putAll(successorSrs)
        out["srs"] = JsonObject(srs)
        return JsonObject(out)
    }

    /**
     * Last-writer overlay for a just-graded local blob. SRS plus run counters
     * (life/best/runs) come from [successor]; do not reuse mergeSrs higher-reps.
     */
    fun overlaySuccessorLocal(base: SaveBlob, successor: SaveBlob): SaveBlob {
        val out = overlaySuccessorSrs(base, successor).toMutableMap()
        successor["life"]?.let { out["life"] = it }
        successor["best"]?.let { out["best"] = it }
        successor["runs"]?.let { out["runs"] = it }
        successor["books"]?.let { out["books"] = it }
        successor["verse"]?.let { out["verse"] = it }
        successor["xp"]?.let { out["xp"] = it }
        successor["oil"]?.let { out["oil"] = it }
        successor["illumReserve"]?.let { out["illumReserve"] = it }
        successor["seals"]?.let { out["seals"] = it }
        successor["board"]?.let { out["board"] = it }
        successor["journal"]?.let { out["journal"] = it }
        successor["habit"]?.let { out["habit"] = it }
        successor["daily"]?.let { out["daily"] = it }
        successor["dailyByEdition"]?.let { out["dailyByEdition"] = it }
        successor["dailyStreak"]?.let { out["dailyStreak"] = it }
        successor["pendingDaily"]?.let { out["pendingDaily"] = it }
        successor["pilgrim"]?.let { out["pilgrim"] = it }
        successor["artifacts"]?.let { out["artifacts"] = it }
        successor["tablets"]?.let { out["tablets"] = it }
        successor["set"]?.let { out["set"] = it }
        successor["ghosts"]?.let { out["ghosts"] = it }
        val overlaid = JsonObject(out)
        return if (overlaid["editions"] is JsonObject) {
            snapshotInto(overlaid, translation(overlaid))
        } else {
            overlaid
        }
    }

    /**
     * After a disk merge written from [successor], keep a newer in-memory
     * publish (e.g. Daily's first finished stamp) instead of assigning the
     * stale merge over it.
     */
    fun commitPersist(merged: SaveBlob, successor: SaveBlob?, latest: SaveBlob?): SaveBlob {
        if (latest != null && latest !== successor) {
            return overlaySuccessorLocal(merged, latest)
        }
        return merged
    }

    /**
     * Recover corrupt JSON to DEFAULT_SAVE and stash the broken raw under [BROKEN_KEY].
     */
    fun loadFromRaw(raw: String?): LoadResult {
        if (raw.isNullOrEmpty()) return LoadResult(clone(DEFAULT))
        return try {
            val parsed = parse(raw)
            LoadResult(MergeSave.migrateBlitzUnits(mergeLoadedSave(parsed)))
        } catch (_: Exception) {
            LoadResult(clone(DEFAULT), brokenRaw = raw)
        }
    }

    fun mergeLoadedSave(s: SaveBlob): SaveBlob {
        val out = DEFAULT.toMutableMap()
        out.putAll(s)
        out["v"] = JsonPrimitive(3)
        out["best"] = assign(DEFAULT["best"]!!.jsonObject, obj(s["best"]))
        out["life"] = assign(DEFAULT["life"]!!.jsonObject, obj(s["life"]))
        out["set"] = assign(DEFAULT["set"]!!.jsonObject, obj(s["set"]))
        out["daily"] = assign(DEFAULT["daily"]!!.jsonObject, obj(s["daily"]))
        out["srs"] = obj(s["srs"])
        out["habit"] = assign(
            buildJsonObject {
                put("count", 0)
                put("lastDate", "")
                put("lastDay", 0)
                put("best", 0)
                put("history", JsonObject(emptyMap()))
            },
            obj(s["habit"]),
        )
        val pilgrimIn = obj(s["pilgrim"])
        val used = pilgrimIn["usedIds"]
        out["pilgrim"] = assign(
            buildJsonObject {
                put("sites", JsonObject(emptyMap()))
                put("lastPlayed", "")
                put("started", 0)
                put("usedIds", JsonArray(emptyList()))
            },
            pilgrimIn,
            buildJsonObject {
                put("sites", obj(pilgrimIn["sites"]))
                put(
                    "usedIds",
                    if (used is JsonArray) JsonArray(used.toList()) else JsonArray(emptyList()),
                )
            },
        )
        out["artifacts"] = assign(
            buildJsonObject {
                put("unlocked", JsonObject(emptyMap()))
                put("seen", JsonObject(emptyMap()))
            },
            obj(s["artifacts"]),
        )
        val journal = s["journal"]
        out["journal"] = if (journal is JsonArray) JsonArray(journal.take(40)) else JsonArray(emptyList())
        val ghostsIn = obj(s["ghosts"])
        out["ghosts"] = assign(
            buildJsonObject {
                put("pilgrimage", JsonNull)
                put("pilgrimageBySite", JsonObject(emptyMap()))
                put("trial", JsonNull)
                put("blitz", JsonNull)
            },
            ghostsIn,
            buildJsonObject {
                put("pilgrimageBySite", obj(ghostsIn["pilgrimageBySite"]))
            },
        )
        out["tablets"] = mergeTabletsSave(s)
        return JsonObject(out)
    }

    private fun mergeTabletsSave(s: SaveBlob): JsonObject {
        val t = obj(s["tablets"])
        // Without Tablets.chapters, keep the game.js fallback ids plus any already stored.
        val ids = linkedSetOf("psalm23", "psalm91", "john1")
        ids.addAll(t.keys)
        val out = mutableMapOf<String, JsonElement>()
        val blank = buildJsonObject {
            put("best", 0)
            put("held", false)
        }
        for (id in ids) {
            out[id] = assign(blank, obj(t[id]))
        }
        return JsonObject(out)
    }

    private fun defaultSave(): SaveBlob = buildJsonObject {
        put("v", 3)
        put("xp", 0)
        put("oil", 0)
        put("illumReserve", 0)
        put("runs", 0)
        putJsonObject("best") {
            put("trial", 0)
            put("endless", 0)
            put("daily", 0)
            put("practice", 0)
            put("recall", 0)
            put("pilgrimage", 0)
            put("pilgrim-recall", 0)
            put("blitz", 0)
            put("tablets", 0)
        }
        put("seals", JsonArray(emptyList()))
        putJsonObject("life") {
            put("correct", 0)
            put("attempts", 0)
            put("bestStreak", 0)
            put("sdBest", 0)
            put("endlessBest", 0)
            put("dailyDone", 0)
            put("perfectActs", 0)
            put("typedExact", 0)
            put("typedAttempts", 0)
            put("reviewsDone", 0)
            put("sitesCleared", 0)
            put("arcsCleared", 0)
            put("blitzBest", 0)
            put("oilSpent", 0)
            put("oilEarned", 0)
            put("quickRewards", 0)
            put("quickRewardXP", 0)
            put("quickRewardOil", 0)
            put("illumRewards", 0)
            put("beatGoliathHeld", false)
            put("tabletHolds", 0)
        }
        putJsonObject("tablets") {
            putJsonObject("psalm23") {
                put("best", 0)
                put("held", false)
            }
            putJsonObject("psalm91") {
                put("best", 0)
                put("held", false)
            }
            putJsonObject("john1") {
                put("best", 0)
                put("held", false)
            }
        }
        put("books", JsonObject(emptyMap()))
        put("verse", JsonObject(emptyMap()))
        put("srs", JsonObject(emptyMap()))
        put("board", JsonArray(emptyList()))
        put("journal", JsonArray(emptyList()))
        putJsonObject("ghosts") {
            put("pilgrimage", JsonNull)
            put("pilgrimageBySite", JsonObject(emptyMap()))
            put("trial", JsonNull)
            put("blitz", JsonNull)
        }
        putJsonObject("daily") {
            put("date", "")
            put("score", 0)
        }
        putJsonObject("dailyByEdition") {
            putJsonObject("kjv") {
                put("date", "")
                put("score", 0)
            }
            putJsonObject("nkjv") {
                put("date", "")
                put("score", 0)
            }
        }
        putJsonObject("habit") {
            put("count", 0)
            put("lastDate", "")
            put("lastDay", 0)
            put("best", 0)
            put("history", JsonObject(emptyMap()))
        }
        putJsonObject("pilgrim") {
            put("sites", JsonObject(emptyMap()))
            put("lastPlayed", "")
            put("started", 0)
            put("usedIds", JsonArray(emptyList()))
        }
        putJsonObject("artifacts") {
            put("unlocked", JsonObject(emptyMap()))
            put("seen", JsonObject(emptyMap()))
        }
        putJsonObject("set") {
            put("music", 0.45)
            put("sfx", 0.7)
            put("musicMute", false)
            put("sfxMute", false)
            put("quality", "high")
            put("qualityLocked", false)
            put("motion", "full")
            put("reduced", false)
            put("shake", true)
            put("voice", true)
            put("diff", "watchman")
            put("translation", "kjv")
            put("translationChosen", false)
            put("tutorialDone", false)
            put("tutorialSeen", false)
            put("tabletsTutorialDone", false)
            put("introPlayed", false)
            put("liveWeather", true)
            put("coldOpenDone", false)
            put("urPrologueDone", false)
            put("quiet", false)
            put("contrast", false)
            put("haptics", true)
            put("singleTap", true)
            put("character", "amina")
            put("scholarId", "amina")
            put("playerName", "")
            put("profileDone", false)
            put("tabletStone", "sandstone")
            put("tabletTrial", false)
            put("vkb", false)
            put("characterDone", false)
        }
    }

    fun translation(save: SaveBlob): String =
        ((save["set"] as? JsonObject)?.get("translation") as? JsonPrimitive)?.contentOrNull ?: "kjv"

    fun translationChosen(save: SaveBlob): Boolean =
        ((save["set"] as? JsonObject)?.get("translationChosen") as? JsonPrimitive)?.booleanOrNull ?: false

    fun translationTag(save: SaveBlob): String =
        if (translation(save) == "nkjv") "NKJV" else "KJV"

    fun translationName(save: SaveBlob): String =
        if (translation(save) == "nkjv") "New King James Version" else "King James Version"

    internal val editionKeys = listOf(
        "xp", "oil", "illumReserve", "runs", "best", "seals", "life", "tablets",
        "books", "verse", "srs", "board", "journal", "ghosts", "daily", "dailyByEdition",
        "dailyStreak", "pendingDaily", "habit", "pilgrim", "artifacts",
    )
    internal val editionFlags = listOf(
        "tutorialDone", "tutorialSeen", "tabletsTutorialDone",
        "coldOpenDone", "urPrologueDone",
    )

    internal fun freshEdition(): JsonObject {
        val snap = mutableMapOf<String, JsonElement>()
        for (k in editionKeys) DEFAULT[k]?.let { snap[k] = it }
        snap["flags"] = buildJsonObject {
            for (k in editionFlags) put(k, false)
        }
        return JsonObject(snap)
    }

    internal fun extractEditionSnapshot(save: SaveBlob, parked: JsonObject? = null): JsonObject {
        val snap = mutableMapOf<String, JsonElement>()
        for (k in editionKeys) {
            val v = save[k] ?: parked?.get(k)
            if (v != null) snap[k] = v
        }
        val parkedFlags = parked?.get("flags") as? JsonObject
        val set = save["set"] as? JsonObject
        snap["flags"] = buildJsonObject {
            for (k in editionFlags) {
                val fromSet = (set?.get(k) as? JsonPrimitive)?.let {
                    it.booleanOrNull ?: (it.content == "true")
                }
                val fromParked = (parkedFlags?.get(k) as? JsonPrimitive)?.let {
                    it.booleanOrNull ?: (it.content == "true")
                } ?: false
                put(k, fromSet ?: fromParked)
            }
        }
        return JsonObject(snap)
    }

    private fun snapshotInto(save: SaveBlob, key: String): SaveBlob {
        val editions = ((save["editions"] as? JsonObject)?.toMutableMap()) ?: mutableMapOf()
        val snap = mutableMapOf<String, JsonElement>()
        for (k in editionKeys) save[k]?.let { snap[k] = it }
        snap["flags"] = buildJsonObject {
            for (k in editionFlags) put(k, boolSet(save, k))
        }
        editions[key] = JsonObject(snap)
        val out = save.toMutableMap()
        out["editions"] = JsonObject(editions)
        return JsonObject(out)
    }

    internal fun applyEditionBlob(save: SaveBlob, key: String): SaveBlob {
        val editions = save["editions"] as? JsonObject ?: return save
        val snap = (editions[key] as? JsonObject) ?: freshEdition()
        val out = save.toMutableMap()
        for (k in editionKeys) {
            out[k] = snap[k] ?: DEFAULT[k] ?: when (k) {
                "pendingDaily" -> JsonNull
                "dailyStreak" -> buildJsonObject {
                    put("count", 0)
                    put("lastDate", "")
                    put("best", 0)
                    put("celebrated", 0)
                }
                "seals", "board", "journal" -> JsonArray(emptyList())
                else -> JsonObject(emptyMap())
            }
        }
        val flags = snap["flags"] as? JsonObject
        val set = ((out["set"] as? JsonObject)?.toMutableMap()) ?: mutableMapOf()
        if (flags != null) {
            for (k in editionFlags) flags[k]?.let { set[k] = it }
        }
        set["translation"] = JsonPrimitive(key)
        out["set"] = JsonObject(set)
        return JsonObject(out)
    }

    private fun parkLegacyEditions(save: SaveBlob): SaveBlob {
        if (save["editions"] != null) return save
        val active = if (translation(save) == "nkjv") "nkjv" else "kjv"
        val other = if (active == "nkjv") "kjv" else "nkjv"
        val parked = snapshotInto(save, active)
        val editions = ((parked["editions"] as? JsonObject)?.toMutableMap()) ?: mutableMapOf()
        if (editions[other] == null) editions[other] = freshEdition()
        val out = parked.toMutableMap()
        out["editions"] = JsonObject(editions)
        out["set"] = JsonObject(
            ((out["set"] as? JsonObject)?.toMutableMap() ?: mutableMapOf()).also {
                it["translation"] = JsonPrimitive(active)
            },
        )
        return applyEditionBlob(JsonObject(out), active)
    }

    fun chooseTranslation(save: SaveBlob, key: String): SaveBlob {
        val next = if (key == "nkjv") "nkjv" else "kjv"
        val parked = parkLegacyEditions(save)
        val current = translation(parked)
        val snapped = snapshotInto(parked, current)
        val applied = if (current == next) snapped else applyEditionBlob(snapped, next)
        return patchSet(
            applied,
            "translation" to JsonPrimitive(next),
            "translationChosen" to JsonPrimitive(true),
        )
    }

    fun settingsOf(save: SaveBlob): JsonObject =
        save["set"] as? JsonObject ?: DEFAULT["set"]!!.jsonObject

    fun boolSet(save: SaveBlob, key: String): Boolean {
        val p = settingsOf(save)[key] as? JsonPrimitive ?: return false
        return p.booleanOrNull ?: (p.content == "true")
    }

    fun stringSet(save: SaveBlob, key: String, default: String = ""): String {
        val el = settingsOf(save)[key] ?: return default
        val p = el as? JsonPrimitive ?: return default
        return p.contentOrNull ?: default
    }

    fun patchSet(save: SaveBlob, vararg pairs: Pair<String, JsonElement>): SaveBlob {
        val set = settingsOf(save).toMutableMap()
        for ((k, v) in pairs) set[k] = v
        val out = save.toMutableMap()
        out["set"] = JsonObject(set)
        return JsonObject(out)
    }

    fun introPlayed(save: SaveBlob): Boolean = boolSet(save, "introPlayed")

    fun playerName(save: SaveBlob): String = stringSet(save, "playerName").trim()

    fun playerDisplayName(save: SaveBlob): String {
        val n = playerName(save)
        return n.ifEmpty { "Pilgrim" }
    }

    fun scholarId(save: SaveBlob): String =
        Scholars.resolve(
            stringSet(save, "scholarId").ifEmpty { stringSet(save, "character") },
        ).id

    fun profileReady(save: SaveBlob): Boolean =
        boolSet(save, "profileDone") && playerName(save).length >= 2

    fun markIntroPlayed(save: SaveBlob): SaveBlob =
        patchSet(save, "introPlayed" to JsonPrimitive(true))

    fun tutorialDone(save: SaveBlob): Boolean = boolSet(save, "tutorialDone")

    fun markTutorialDone(save: SaveBlob): SaveBlob = patchSet(
        save,
        "tutorialDone" to JsonPrimitive(true),
        "tutorialSeen" to JsonPrimitive(true),
    )

    fun commitProfile(save: SaveBlob, name: String, scholarId: String): SaveBlob {
        val id = Scholars.resolve(scholarId).id
        val trimmed = name.trim().take(32)
        return patchSet(
            save,
            "playerName" to JsonPrimitive(trimmed),
            "scholarId" to JsonPrimitive(id),
            "character" to JsonPrimitive(id),
            "profileDone" to JsonPrimitive(true),
            "characterDone" to JsonPrimitive(true),
        )
    }

    private fun obj(el: JsonElement?): JsonObject =
        el as? JsonObject ?: JsonObject(emptyMap())

    private fun assign(vararg objs: JsonObject): JsonObject {
        val map = mutableMapOf<String, JsonElement>()
        for (o in objs) map.putAll(o)
        return JsonObject(map)
    }
}

data class LoadResult(
    val save: SaveBlob,
    val brokenRaw: String? = null,
)
