package app.completetheverse.core.mergesave

import app.completetheverse.core.play.Ghosts
import app.completetheverse.core.save.Save
import app.completetheverse.core.save.SaveBlob
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import kotlin.math.max

object MergeSave {
    private const val BLITZ_VERSE_CEILING = 200.0

    fun merge(local: SaveBlob?, remote: SaveBlob?): SaveBlob {
        val loc = local ?: JsonObject(emptyMap())
        val rem = remote ?: JsonObject(emptyMap())
        if (isEmptySave(rem)) {
            return migrateBlitzUnits(Save.clone(loc))
        }
        val hasEditions = loc["editions"] is JsonObject ||
            rem["editions"] is JsonObject ||
            Save.translation(loc) != Save.translation(rem)
        if (!hasEditions) {
            return mergeFlat(loc, rem)
        }
        val mergedSet = mergeSet(obj(rem["set"]), obj(loc["set"]))
        val active = (mergedSet["translation"] as? JsonPrimitive)?.contentOrNull
            ?.let { if (it == "nkjv") "nkjv" else "kjv" } ?: "kjv"

        val kjvMerged = mergeEditionBucket(editionBucket(loc, "kjv"), editionBucket(rem, "kjv"))
        val nkjvMerged = mergeEditionBucket(editionBucket(loc, "nkjv"), editionBucket(rem, "nkjv"))

        val out = Save.clone(loc).toMutableMap()
        out["v"] = JsonPrimitive(max(orDefault(loc["v"], 3), orDefault(rem["v"], 3)))
        out["set"] = mergedSet
        out["editions"] = buildJsonObject {
            put("kjv", kjvMerged)
            put("nkjv", nkjvMerged)
        }
        return migrateBlitzUnits(Save.applyEditionBlob(JsonObject(out), active))
    }

    private fun isEmptySave(rem: SaveBlob): Boolean =
        isJsFalsy(rem["pilgrim"]) &&
            isJsFalsy(rem["best"]) &&
            isJsFalsy(rem["srs"]) &&
            isJsFalsy(rem["editions"])

    private fun editionBucket(src: SaveBlob, key: String): JsonObject {
        val cur = if (Save.translation(src) == "nkjv") "nkjv" else "kjv"
        val editions = src["editions"] as? JsonObject
        val parked = editions?.get(key) as? JsonObject
        if (cur == key) {
            if (src.isEmpty()) return parked ?: JsonObject(emptyMap())
            return Save.extractEditionSnapshot(src, parked)
        }
        return parked ?: JsonObject(emptyMap())
    }

    private fun mergeEditionBucket(a: JsonObject, b: JsonObject): JsonObject {
        val aEmpty = a.isEmpty()
        val bEmpty = b.isEmpty()
        if (aEmpty && bEmpty) return Save.freshEdition()
        val merged = when {
            aEmpty -> migrateBlitzUnits(Save.clone(b))
            bEmpty -> migrateBlitzUnits(Save.clone(a))
            else -> mergeFlat(a, b)
        }.toMutableMap()
        merged.remove("editions")
        merged.remove("set")
        merged.remove("v")
        val aFlags = obj(a["flags"])
        val bFlags = obj(b["flags"])
        merged["flags"] = buildJsonObject {
            for (k in Save.editionFlags) {
                put(k, isJsTruthy(aFlags[k]) || isJsTruthy(bFlags[k]))
            }
        }
        return JsonObject(merged)
    }

    private fun mergeSet(remSet: JsonObject, locSet: JsonObject): JsonObject {
        val merged = assign(remSet, locSet).toMutableMap()
        if (!isJsTruthy(locSet["translationChosen"]) && isJsTruthy(remSet["translationChosen"])) {
            remSet["translation"]?.let { merged["translation"] = it }
            merged["translationChosen"] = JsonPrimitive(true)
        }
        if (isJsTruthy(locSet["introPlayed"]) || isJsTruthy(remSet["introPlayed"])) {
            merged["introPlayed"] = JsonPrimitive(true)
        }
        return JsonObject(merged)
    }

    private fun mergeFlat(loc: SaveBlob, rem: SaveBlob): SaveBlob {
        if (isEmptySave(rem)) {
            return migrateBlitzUnits(Save.clone(loc))
        }
        val out = Save.clone(loc).toMutableMap()
        out["v"] = JsonPrimitive(max(orDefault(loc["v"], 3), orDefault(rem["v"], 3)))
        out["xp"] = maxNum(loc["xp"], rem["xp"])
        out["oil"] = maxNum(loc["oil"], rem["oil"])
        out["illumReserve"] = maxNum(loc["illumReserve"], rem["illumReserve"])
        out["runs"] = maxNum(loc["runs"], rem["runs"])
        out["seals"] = unionArr(loc["seals"], rem["seals"])
        mergeBestLife(out, loc, rem)
        out["books"] = mergeMapMax(obj(loc["books"]), obj(rem["books"]), listOf("c", "a"))
        out["verse"] = mergeMapMax(obj(loc["verse"]), obj(rem["verse"]), listOf("c", "a", "streak", "best"))
        out["srs"] = mergeSrs(obj(loc["srs"]), obj(rem["srs"]))
        out["pilgrim"] = mergePilgrim(obj(loc["pilgrim"]), obj(rem["pilgrim"]))
        out["artifacts"] = mergeArtifacts(obj(loc["artifacts"]), obj(rem["artifacts"]))
        out["tablets"] = mergeTablets(obj(loc["tablets"]), obj(rem["tablets"]))
        out["daily"] = mergeDaily(loc, rem)
        if (loc["dailyByEdition"] != null || rem["dailyByEdition"] != null) {
            out["dailyByEdition"] = mergeDailyByEdition(loc, rem)
        }
        if (loc["habit"] != null || rem["habit"] != null) {
            out["habit"] = mergeHabit(obj(loc["habit"]), obj(rem["habit"]))
        }
        if (loc["dailyStreak"] != null || rem["dailyStreak"] != null) {
            out["dailyStreak"] = mergeDailyStreak(obj(loc["dailyStreak"]), obj(rem["dailyStreak"]))
        }
        if (loc["journal"] != null || rem["journal"] != null) {
            val lj = loc["journal"] as? JsonArray
            val rj = rem["journal"] as? JsonArray
            out["journal"] = when {
                lj != null && lj.isNotEmpty() -> lj
                rj != null -> JsonArray(rj.take(40))
                else -> JsonArray(emptyList())
            }
        }
        out["set"] = mergeSet(obj(rem["set"]), obj(loc["set"]))
        out["ghosts"] = Ghosts.merge(obj(loc["ghosts"]), obj(rem["ghosts"]))
        val localBoard = loc["board"]
        out["board"] = if (localBoard is JsonArray && localBoard.isNotEmpty()) {
            localBoard
        } else {
            val rb = rem["board"]
            if (rb != null && rb !is JsonNull) rb else JsonArray(emptyList())
        }
        return migrateBlitzUnits(JsonObject(out))
    }

    fun migrateBlitzUnits(out: SaveBlob): SaveBlob {
        val map = out.toMutableMap()
        val best = obj(map["best"]).toMutableMap()
        val life = obj(map["life"]).toMutableMap()
        val bestBlitz = jsNumber(best["blitz"])
        val verses = jsNumber(life["blitzBest"])
        if (bestBlitz > BLITZ_VERSE_CEILING && bestBlitz != verses) {
            best["blitz"] = jsonNumber(verses)
        }
        map["best"] = JsonObject(best)
        map["life"] = JsonObject(life)
        val ghostsEl = map["ghosts"]
        if (ghostsEl is JsonObject && ghostsEl["blitz"] != null && ghostsEl["blitz"] !is JsonNull) {
            val g = obj(ghostsEl["blitz"])
            val gs = jsNumber(g["score"])
            val newBest = jsNumber(JsonObject(best)["blitz"])
            if (gs > BLITZ_VERSE_CEILING && gs != newBest) {
                val ghosts = ghostsEl.toMutableMap()
                ghosts["blitz"] = JsonNull
                map["ghosts"] = JsonObject(ghosts)
            }
        }
        return JsonObject(map)
    }

    fun mergeSrs(a: JsonObject, b: JsonObject): JsonObject {
        val keys = linkedSetOf<String>()
        keys.addAll(a.keys)
        keys.addAll(b.keys)
        val out = mutableMapOf<String, JsonElement>()
        for (k in keys) {
            val x = a[k]
            val y = b[k]
            if (x == null || x is JsonNull) {
                if (y != null) out[k] = y
                continue
            }
            if (y == null || y is JsonNull) {
                out[k] = x
                continue
            }
            val xr = jsNumber(x.jsonObjectOrNull()?.get("reps"))
            val yr = jsNumber(y.jsonObjectOrNull()?.get("reps"))
            out[k] = when {
                yr > xr -> y
                xr > yr -> x
                else -> {
                    val xl = jsNumber(x.jsonObjectOrNull()?.get("last"))
                    val yl = jsNumber(y.jsonObjectOrNull()?.get("last"))
                    if (yl >= xl) y else x
                }
            }
        }
        return JsonObject(out)
    }

    fun mergeArtifacts(a: JsonObject, b: JsonObject): JsonObject {
        val au = obj(a["unlocked"])
        val bu = obj(b["unlocked"])
        val unlockedKeys = linkedSetOf<String>()
        unlockedKeys.addAll(au.keys)
        unlockedKeys.addAll(bu.keys)
        val unlocked = mutableMapOf<String, JsonElement>()
        for (k in unlockedKeys) {
            unlocked[k] = maxNum(au[k], bu[k])
        }
        val asSeen = obj(a["seen"])
        val bsSeen = obj(b["seen"])
        val seenKeys = linkedSetOf<String>()
        seenKeys.addAll(asSeen.keys)
        seenKeys.addAll(bsSeen.keys)
        val seen = mutableMapOf<String, JsonElement>()
        for (k in seenKeys) {
            seen[k] = JsonPrimitive(isJsTruthy(asSeen[k]) || isJsTruthy(bsSeen[k]))
        }
        return buildJsonObject {
            put("unlocked", JsonObject(unlocked))
            put("seen", JsonObject(seen))
        }
    }

    fun mergePilgrim(a: JsonObject, b: JsonObject): JsonObject {
        val aSites = obj(a["sites"])
        val bSites = obj(b["sites"])
        val keys = linkedSetOf<String>()
        keys.addAll(aSites.keys)
        keys.addAll(bSites.keys)
        val sites = mutableMapOf<String, JsonElement>()
        for (k in keys) {
            sites[k] = mergeSiteRec(obj(aSites[k]), obj(bSites[k]))
        }
        return buildJsonObject {
            put("sites", JsonObject(sites))
            put("lastPlayed", firstTruthyString(b["lastPlayed"], a["lastPlayed"]))
            put("started", jsonNumber(firstTruthyNumber(a["started"], b["started"])))
            put("usedIds", unionArr(a["usedIds"], b["usedIds"]))
        }
    }

    fun mergeTablets(a: JsonObject, b: JsonObject): JsonObject {
        val keys = linkedSetOf<String>()
        keys.addAll(a.keys)
        keys.addAll(b.keys)
        val out = mutableMapOf<String, JsonElement>()
        for (k in keys) {
            val x = obj(a[k])
            val y = obj(b[k])
            val row = mutableMapOf<String, JsonElement>(
                "best" to maxNum(x["best"], y["best"]),
                "held" to JsonPrimitive(isJsTruthy(x["held"]) || isJsTruthy(y["held"])),
            )
            val lv = mutableMapOf<String, JsonElement>()
            val xLevels = obj(x["levels"])
            val yLevels = obj(y["levels"])
            for (n in 1..3) {
                val ns = n.toString()
                val lx = obj(xLevels[ns] ?: xLevels[n.toString()])
                val ly = obj(yLevels[ns] ?: yLevels[n.toString()])
                if (!(isJsTruthy(lx["held"]) || isJsTruthy(lx["best"]) || isJsTruthy(ly["held"]) || isJsTruthy(ly["best"]))) {
                    continue
                }
                lv[ns] = buildJsonObject {
                    put("best", maxNum(lx["best"], ly["best"]))
                    put("held", isJsTruthy(lx["held"]) || isJsTruthy(ly["held"]))
                }
            }
            if (lv.isNotEmpty()) row["levels"] = JsonObject(lv)
            out[k] = JsonObject(row)
        }
        return JsonObject(out)
    }

    fun mergeDaily(local: SaveBlob, remote: SaveBlob): JsonObject =
        mergeDailyEntry(obj(local["daily"]), obj(remote["daily"]))

    private fun mergeDailyEntry(ld: JsonObject, rd: JsonObject): JsonObject {
        val ldDate = ld["date"]?.jsonPrimitive?.contentOrNull.orEmpty()
        val rdDate = rd["date"]?.jsonPrimitive?.contentOrNull.orEmpty()
        if (ldDate.isNotEmpty() && rdDate.isNotEmpty() && ldDate == rdDate) {
            return buildJsonObject {
                put("date", ldDate)
                put("score", maxNum(ld["score"], rd["score"]))
            }
        }
        if (rdDate.isNotEmpty() && (ldDate.isEmpty() || rdDate > ldDate)) {
            return buildJsonObject {
                put("date", rdDate)
                put("score", jsonNumber(jsNumber(rd["score"])))
            }
        }
        return buildJsonObject {
            put("date", ldDate)
            put("score", jsonNumber(jsNumber(ld["score"])))
        }
    }

    private fun mergeDailyByEdition(local: SaveBlob, remote: SaveBlob): JsonObject {
        val lde = obj(local["dailyByEdition"])
        val rde = obj(remote["dailyByEdition"])
        return buildJsonObject {
            put("kjv", mergeDailyEntry(obj(lde["kjv"]), obj(rde["kjv"])))
            put("nkjv", mergeDailyEntry(obj(lde["nkjv"]), obj(rde["nkjv"])))
        }
    }

    private fun mergeHabit(lh: JsonObject, rh: JsonObject): JsonObject {
        val lDate = lh["lastDate"]?.jsonPrimitive?.contentOrNull.orEmpty()
        val rDate = rh["lastDate"]?.jsonPrimitive?.contentOrNull.orEmpty()
        val useRemote = rDate.isNotEmpty() && (lDate.isEmpty() || rDate > lDate)
        val sameDate = lDate.isNotEmpty() && lDate == rDate
        val count = when {
            sameDate -> maxNum(lh["count"], rh["count"])
            useRemote -> jsonNumber(jsNumber(rh["count"]))
            else -> jsonNumber(jsNumber(lh["count"]))
        }
        val lastDate = if (useRemote) rDate else lDate
        val lastDay = maxNum(lh["lastDay"], rh["lastDay"])
        val history = assign(obj(rh["history"]), obj(lh["history"]))
        return buildJsonObject {
            put("count", count)
            put("lastDate", lastDate)
            put("lastDay", lastDay)
            put("best", maxNum(lh["best"], rh["best"]))
            put("history", history)
        }
    }

    private fun mergeDailyStreak(ls: JsonObject, rs: JsonObject): JsonObject {
        val lDate = ls["lastDate"]?.jsonPrimitive?.contentOrNull.orEmpty()
        val rDate = rs["lastDate"]?.jsonPrimitive?.contentOrNull.orEmpty()
        val useRemote = rDate.isNotEmpty() && (lDate.isEmpty() || rDate > lDate)
        val sameDate = lDate.isNotEmpty() && lDate == rDate
        val count = when {
            sameDate -> maxNum(ls["count"], rs["count"])
            useRemote -> jsonNumber(jsNumber(rs["count"]))
            else -> jsonNumber(jsNumber(ls["count"]))
        }
        return buildJsonObject {
            put("count", count)
            put("lastDate", if (useRemote) rDate else lDate)
            put("best", maxNum(ls["best"], rs["best"]))
            put("celebrated", maxNum(ls["celebrated"], rs["celebrated"]))
        }
    }

    fun mergeBestLife(out: MutableMap<String, JsonElement>, local: SaveBlob, remote: SaveBlob) {
        val lb = obj(local["best"])
        val rb = obj(remote["best"])
        val best = assign(rb, lb).toMutableMap()
        for (k in best.keys.toList()) {
            val lv = lb[k]
            val rv = rb[k]
            if (lv is JsonObject || rv is JsonObject) {
                best[k] = buildJsonObject {
                    val lo = obj(lv)
                    val ro = obj(rv)
                    val subKeys = linkedSetOf<String>()
                    subKeys.addAll(lo.keys)
                    subKeys.addAll(ro.keys)
                    for (sk in subKeys) {
                        put(sk, maxNum(lo[sk], ro[sk]))
                    }
                }
            } else {
                best[k] = maxNum(lv, rv)
            }
        }
        out["best"] = JsonObject(best)
        val ll = obj(local["life"])
        val rl = obj(remote["life"])
        val life = assign(rl, ll).toMutableMap()
        val lifeKeys = linkedSetOf<String>()
        lifeKeys.addAll(ll.keys)
        lifeKeys.addAll(rl.keys)
        for (k in lifeKeys) {
            life[k] = maxNum(ll[k], rl[k])
        }
        out["life"] = JsonObject(life)
    }

    fun maxNum(a: JsonElement?, b: JsonElement?): JsonPrimitive {
        val an = jsNumber(a)
        val bn = jsNumber(b)
        return jsonNumber(if (an > bn) an else bn)
    }

    fun unionArr(a: JsonElement?, b: JsonElement?): JsonArray {
        val out = mutableListOf<JsonElement>()
        val seen = mutableSetOf<String>()
        val items = mutableListOf<JsonElement>()
        if (a is JsonArray) items.addAll(a)
        if (b is JsonArray) items.addAll(b)
        for (x in items) {
            val k = jsString(x)
            if (k !in seen) {
                seen.add(k)
                out.add(x)
            }
        }
        return JsonArray(out)
    }

    fun shouldFlushBlitz(signedIn: Boolean, save: SaveBlob): Boolean {
        if (!signedIn) return false
        return blitzBest(save) > 0
    }

    fun blitzBest(save: SaveBlob): Int = jsNumber(obj(save["best"])["blitz"]).toInt()

    fun blitzSubmitPayload(save: SaveBlob): JsonObject {
        val score = blitzBest(save)
        val diff = obj(save["set"])["diff"]?.jsonPrimitive?.contentOrNull ?: "watchman"
        val ghost = obj(save["ghosts"])["blitz"]
        val survived = when (ghost) {
            is JsonObject -> jsNumber(ghost["survived_ms"] ?: ghost["total_ms"])
            else -> 0.0
        }
        return buildJsonObject {
            put("kind", "blitz")
            put("score", score)
            put("correct", score)
            put("survived_ms", survived.toInt())
            put("diff", diff)
        }
    }

    private fun mergeSiteRec(a: JsonObject, b: JsonObject): JsonObject = buildJsonObject {
        put("cleared", isJsTruthy(a["cleared"]) || isJsTruthy(b["cleared"]))
        put("best", maxNum(a["best"], b["best"]))
        put("bestAccuracy", maxNum(a["bestAccuracy"], b["bestAccuracy"]))
        put("attempts", maxNum(a["attempts"], b["attempts"]))
        put("clearedAt", jsonNumber(firstTruthyNumber(a["clearedAt"], b["clearedAt"])))
        put("perfect", isJsTruthy(a["perfect"]) || isJsTruthy(b["perfect"]))
    }

    private fun mergeMapMax(a: JsonObject, b: JsonObject, fields: List<String>): JsonObject {
        val keys = linkedSetOf<String>()
        keys.addAll(a.keys)
        keys.addAll(b.keys)
        val out = mutableMapOf<String, JsonElement>()
        for (k in keys) {
            val x = obj(a[k])
            val y = obj(b[k])
            val row = mutableMapOf<String, JsonElement>()
            for (f in fields) {
                row[f] = maxNum(x[f], y[f])
            }
            val leftoverKeys = linkedSetOf<String>()
            leftoverKeys.addAll(x.keys)
            leftoverKeys.addAll(y.keys)
            for (f in leftoverKeys) {
                if (f !in row) {
                    row[f] = y[f] ?: x[f]!!
                }
            }
            out[k] = JsonObject(row)
        }
        return JsonObject(out)
    }

    private fun obj(el: JsonElement?): JsonObject = el as? JsonObject ?: JsonObject(emptyMap())

    private fun assign(vararg objs: JsonObject): JsonObject {
        val map = mutableMapOf<String, JsonElement>()
        for (o in objs) map.putAll(o)
        return JsonObject(map)
    }

    private fun JsonElement.jsonObjectOrNull(): JsonObject? = this as? JsonObject
}

internal fun jsNumber(el: JsonElement?): Double {
    if (el == null || el is JsonNull) return 0.0
    val p = el as? JsonPrimitive ?: return 0.0
    p.booleanOrNullCompat()?.let { return if (it) 1.0 else 0.0 }
    p.doubleOrNull?.let { return if (it.isNaN()) 0.0 else it }
    val content = p.content
    return content.toDoubleOrNull() ?: 0.0
}

internal fun jsonNumber(n: Double): JsonPrimitive {
    val i = n.toLong()
    return if (n == i.toDouble()) JsonPrimitive(i) else JsonPrimitive(n)
}

internal fun jsString(el: JsonElement): String {
    val p = el as? JsonPrimitive ?: return el.toString()
    return p.content
}

internal fun isJsFalsy(el: JsonElement?): Boolean {
    if (el == null || el is JsonNull) return true
    val p = el as? JsonPrimitive ?: return false
    p.booleanOrNullCompat()?.let { return !it }
    p.doubleOrNull?.let { return it == 0.0 || it.isNaN() }
    if (p.isString) return p.content.isEmpty()
    return false
}

internal fun isJsTruthy(el: JsonElement?): Boolean = !isJsFalsy(el)

internal fun orDefault(el: JsonElement?, default: Int): Int =
    if (isJsFalsy(el)) default else jsNumber(el).toInt()

internal fun firstTruthyNumber(a: JsonElement?, b: JsonElement?): Double {
    if (isJsTruthy(a)) return jsNumber(a)
    if (isJsTruthy(b)) return jsNumber(b)
    return 0.0
}

internal fun firstTruthyString(a: JsonElement?, b: JsonElement?): String {
    if (isJsTruthy(a)) return jsString(a!!)
    if (isJsTruthy(b)) return jsString(b!!)
    return ""
}

private fun JsonPrimitive.booleanOrNullCompat(): Boolean? {
    if (content == "true") return true
    if (content == "false") return false
    return null
}
