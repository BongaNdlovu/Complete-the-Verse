package app.completetheverse.core.save

import app.completetheverse.core.mergesave.MergeSave
import app.completetheverse.core.pilgrimage.Sites
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonObject
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue

class EditionIsolationTest {
    private fun loadResource(path: String): String =
        javaClass.getResourceAsStream(path)!!.bufferedReader().use { it.readText() }

    private fun kjvPopulatedSave(): SaveBlob {
        val base = Save.markIntroPlayed(Save.DEFAULT).toMutableMap()
        base["xp"] = JsonPrimitive(140)
        base["illumReserve"] = JsonPrimitive(3)
        base["seals"] = buildJsonArray { add(JsonPrimitive("first-light")) }
        base["board"] = buildJsonArray {
            add(buildJsonObject { put("score", 950) })
        }
        base["journal"] = buildJsonArray {
            add(buildJsonObject { put("ref", "Genesis 1:1") })
        }
        base["habit"] = buildJsonObject {
            put("count", 4)
            put("lastDate", "2026-09-04")
            put("lastDay", 1234)
            put("best", 4)
            putJsonObject("history") { put("2026-09-04", true) }
        }
        base["dailyByEdition"] = buildJsonObject {
            putJsonObject("kjv") {
                put("date", "2026-09-04")
                put("score", 880)
            }
            putJsonObject("nkjv") {
                put("date", "")
                put("score", 0)
            }
        }
        base["srs"] = buildJsonObject {
            putJsonObject("gen-1-1") {
                put("reps", 3)
                put("due", 25)
                put("last", 10)
                put("ef", 2.5)
                put("ivl", 15)
                put("lapses", 0)
            }
        }
        return JsonObject(base)
    }

    @Test
    fun switchingToEmptyNkjvAndCombiningAgainstKjvDiskDoesNotBleed() {
        val kjvDisk = kjvPopulatedSave()
        val nkjvMemory = Save.chooseTranslation(kjvDisk, "nkjv")

        val combined = Save.combineLocalSnapshots(nkjvMemory, kjvDisk)

        assertEquals("nkjv", Save.translation(combined))
        assertTrue(Save.introPlayed(combined), "introPlayed must remain true when choosing NKJV")
        assertEquals(0, combined["xp"]?.jsonPrimitive?.intOrNull)
        assertEquals(0, combined["illumReserve"]?.jsonPrimitive?.intOrNull)
        assertTrue(combined["srs"]!!.jsonObject.isEmpty(), "KJV SRS cards must not bleed into empty NKJV")
        assertTrue(combined["seals"]!!.jsonArray.isEmpty(), "KJV seals must not bleed into NKJV")
        assertTrue(combined["board"]!!.jsonArray.isEmpty(), "KJV board must not bleed into NKJV")
        assertTrue(combined["journal"]!!.jsonArray.isEmpty(), "KJV journal must not bleed into NKJV")
        assertEquals(0, combined["habit"]!!.jsonObject["count"]?.jsonPrimitive?.intOrNull)

        // Parked KJV bucket must preserve all KJV progress intact.
        val kjvParked = combined["editions"]!!.jsonObject["kjv"]!!.jsonObject
        assertEquals(140, kjvParked["xp"]?.jsonPrimitive?.intOrNull)
        assertEquals(3, kjvParked["illumReserve"]?.jsonPrimitive?.intOrNull)
        assertTrue(kjvParked["srs"]!!.jsonObject.containsKey("gen-1-1"))
        assertEquals(1, kjvParked["seals"]!!.jsonArray.size)
        assertEquals(1, kjvParked["board"]!!.jsonArray.size)
        assertEquals(1, kjvParked["journal"]!!.jsonArray.size)
        assertEquals(4, kjvParked["habit"]!!.jsonObject["count"]?.jsonPrimitive?.intOrNull)

        // Switching back to KJV and combining against NKJV disk restores all KJV state.
        val backToKjv = Save.chooseTranslation(combined, "kjv")
        val restored = Save.combineLocalSnapshots(backToKjv, combined)
        assertEquals("kjv", Save.translation(restored))
        assertEquals(140, restored["xp"]?.jsonPrimitive?.intOrNull)
        assertEquals(3, restored["illumReserve"]?.jsonPrimitive?.intOrNull)
        assertTrue(restored["srs"]!!.jsonObject.containsKey("gen-1-1"))
        assertEquals(1, restored["seals"]!!.jsonArray.size)
        assertEquals(1, restored["board"]!!.jsonArray.size)
        assertEquals(1, restored["journal"]!!.jsonArray.size)
        assertEquals(4, restored["habit"]!!.jsonObject["count"]?.jsonPrimitive?.intOrNull)
        assertTrue(restored["editions"]!!.jsonObject["nkjv"]!!.jsonObject["srs"]!!.jsonObject.isEmpty())
    }

    @Test
    fun overlaySuccessorSrsClearsEmptyEditionSrs() {
        val kjv = kjvPopulatedSave()
        val nkjvEmpty = Save.chooseTranslation(Save.DEFAULT, "nkjv")
        val overlaid = Save.overlaySuccessorSrs(kjv, nkjvEmpty)
        assertTrue(overlaid["srs"]!!.jsonObject.isEmpty())
    }

    @Test
    fun cloudMergeKeepsKjvAndNkjvStrictlyIsolatedAcrossDevices() {
        // Local device is active on NKJV with NKJV card + parked KJV progress.
        val kjvLocalBase = kjvPopulatedSave()
        val localNkjvStart = Save.chooseTranslation(kjvLocalBase, "nkjv").toMutableMap()
        localNkjvStart["xp"] = JsonPrimitive(55)
        localNkjvStart["seals"] = buildJsonArray { add(JsonPrimitive("nkjv-local-seal")) }
        localNkjvStart["srs"] = buildJsonObject {
            putJsonObject("nkjv~gen-2-7") {
                put("reps", 2)
                put("due", 18)
                put("last", 12)
                put("ef", 2.5)
                put("ivl", 6)
                put("lapses", 0)
            }
        }
        val local = JsonObject(localNkjvStart)

        // Remote device is active on KJV with higher KJV progress + parked NKJV card.
        val remoteKjv = Json.parseToJsonElement(
            """
            {
              "v": 3,
              "xp": 320,
              "illumReserve": 5,
              "seals": ["kjv-remote-seal"],
              "best": { "trial": 900 },
              "life": { "correct": 25 },
              "srs": {
                "gen-1-1": { "reps": 5, "due": 40, "last": 15, "ef": 2.6, "ivl": 30, "lapses": 0 },
                "exo-3-14": { "reps": 1, "due": 12, "last": 11, "ef": 2.5, "ivl": 1, "lapses": 0 }
              },
              "pilgrim": { "sites": {}, "lastPlayed": "", "started": 0, "usedIds": [] },
              "set": { "translation": "kjv", "translationChosen": true, "introPlayed": true },
              "editions": {
                "kjv": {
                  "xp": 320,
                  "seals": ["kjv-remote-seal"],
                  "srs": {
                    "gen-1-1": { "reps": 5, "due": 40, "last": 15, "ef": 2.6, "ivl": 30, "lapses": 0 },
                    "exo-3-14": { "reps": 1, "due": 12, "last": 11, "ef": 2.5, "ivl": 1, "lapses": 0 }
                  }
                },
                "nkjv": {
                  "xp": 90,
                  "seals": ["nkjv-remote-seal"],
                  "srs": {
                    "nkjv~jhn-3-16": { "reps": 4, "due": 30, "last": 14, "ef": 2.5, "ivl": 14, "lapses": 0 }
                  },
                  "pilgrim": { "sites": {}, "lastPlayed": "", "started": 0, "usedIds": [] },
                  "best": {},
                  "life": {}
                }
              }
            }
            """.trimIndent(),
        ).jsonObject

        val merged = MergeSave.merge(local, remoteKjv)

        // Active edition remains local's NKJV with merged NKJV progress ONLY.
        assertEquals("nkjv", Save.translation(merged))
        assertEquals(90, merged["xp"]?.jsonPrimitive?.intOrNull)
        val nkjvSrs = merged["srs"]!!.jsonObject
        assertTrue(nkjvSrs.containsKey("nkjv~gen-2-7"))
        assertTrue(nkjvSrs.containsKey("nkjv~jhn-3-16"))
        assertFalse(nkjvSrs.containsKey("gen-1-1"), "KJV card must not leak into NKJV")
        assertFalse(nkjvSrs.containsKey("exo-3-14"), "KJV card must not leak into NKJV")
        val nkjvSeals = merged["seals"]!!.jsonArray.map { it.jsonPrimitive.content }
        assertTrue("nkjv-local-seal" in nkjvSeals && "nkjv-remote-seal" in nkjvSeals)
        assertFalse("first-light" in nkjvSeals)
        assertFalse("kjv-remote-seal" in nkjvSeals)

        // KJV edition bucket has merged KJV progress ONLY.
        val kjvMerged = merged["editions"]!!.jsonObject["kjv"]!!.jsonObject
        assertEquals(320, kjvMerged["xp"]?.jsonPrimitive?.intOrNull)
        assertEquals(5, kjvMerged["illumReserve"]?.jsonPrimitive?.intOrNull)
        val kjvSrs = kjvMerged["srs"]!!.jsonObject
        assertEquals(5, kjvSrs["gen-1-1"]!!.jsonObject["reps"]?.jsonPrimitive?.intOrNull)
        assertTrue(kjvSrs.containsKey("exo-3-14"))
        assertFalse(kjvSrs.containsKey("nkjv~gen-2-7"), "NKJV card must not leak into KJV")
        assertFalse(kjvSrs.containsKey("nkjv~jhn-3-16"), "NKJV card must not leak into KJV")
        val kjvSeals = kjvMerged["seals"]!!.jsonArray.map { it.jsonPrimitive.content }
        assertTrue("first-light" in kjvSeals && "kjv-remote-seal" in kjvSeals)
        assertFalse("nkjv-local-seal" in kjvSeals)
        assertFalse("nkjv-remote-seal" in kjvSeals)
    }

    @Test
    fun freshDeviceCloudMergeAdoptsRemoteNkjvAndIntroPlayed() {
        val remote = Json.parseToJsonElement(
            """
            {
              "v": 3,
              "xp": 75,
              "best": { "trial": 100 },
              "life": { "correct": 3 },
              "srs": { "nkjv~gen-1-1": { "reps": 1, "due": 5, "last": 4, "ef": 2.5, "ivl": 1, "lapses": 0 } },
              "pilgrim": { "sites": {}, "lastPlayed": "", "started": 0, "usedIds": [] },
              "set": { "translation": "nkjv", "translationChosen": true, "introPlayed": true },
              "editions": {
                "kjv": { "xp": 20, "srs": {}, "best": {}, "life": {}, "pilgrim": { "sites": {}, "lastPlayed": "", "started": 0, "usedIds": [] } },
                "nkjv": { "xp": 75, "srs": { "nkjv~gen-1-1": { "reps": 1, "due": 5, "last": 4, "ef": 2.5, "ivl": 1, "lapses": 0 } }, "best": { "trial": 100 }, "life": { "correct": 3 }, "pilgrim": { "sites": {}, "lastPlayed": "", "started": 0, "usedIds": [] } }
              }
            }
            """.trimIndent(),
        ).jsonObject

        val merged = MergeSave.merge(Save.DEFAULT, remote)
        assertEquals("nkjv", Save.translation(merged))
        assertTrue(Save.translationChosen(merged))
        assertTrue(Save.introPlayed(merged))
        assertEquals(75, merged["xp"]?.jsonPrimitive?.intOrNull)
        assertEquals(20, merged["editions"]!!.jsonObject["kjv"]!!.jsonObject["xp"]?.jsonPrimitive?.intOrNull)
    }

    @Test
    fun choosingNkjvNeverResetsIntroPlayedEvenWithLegacyEditionFlags() {
        val withLegacyFalseFlag = Json.parseToJsonElement(
            """
            {
              "v": 3,
              "set": { "translation": "kjv", "translationChosen": false, "introPlayed": true },
              "editions": {
                "kjv": { "flags": { "introPlayed": true } },
                "nkjv": { "flags": { "introPlayed": false } }
              }
            }
            """.trimIndent(),
        ).jsonObject
        val chosen = Save.chooseTranslation(Save.mergeLoadedSave(withLegacyFalseFlag), "nkjv")
        assertEquals("nkjv", Save.translation(chosen))
        assertTrue(Save.introPlayed(chosen), "choosing NKJV must not bounce player back to Intro")
    }

    @Test
    fun nkjvSiteQuotesOverrideKjvPilgrimageQuotes() {
        val baseRoad = Sites.parse(loadResource("/content/sites.json"))
        val nkjvRoad = Sites.applyQuotes(baseRoad, loadResource("/content/nkjv/sites-quotes.json"))
        assertEquals(baseRoad.sites.size, nkjvRoad.sites.size)
        val kjvBeth = baseRoad.sites.first { it.id == "bethlehem" }.quote
        val nkjvBeth = nkjvRoad.sites.first { it.id == "bethlehem" }.quote
        assertNotEquals(kjvBeth, nkjvBeth)
        assertTrue(nkjvBeth.contains("swaddling cloths"), "expected NKJV quote for Bethlehem, got: $nkjvBeth")
        val nkjvUr = nkjvRoad.sites.first { it.id == "ur" }.quote
        assertTrue(nkjvUr.contains("Ur of the Chaldeans"), "expected NKJV quote for Ur, got: $nkjvUr")
    }
}
