package app.completetheverse.core.pilgrimage

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject

@Serializable
data class Site(
    val id: String,
    val name: String,
    val arc: String,
    val era: String = "",
    val quote: String = "",
    val quoteRef: String = "",
    val books: List<String> = emptyList(),
    val coords: List<Double> = emptyList(),
    val description: String = "",
    val context: String = "",
    val tag: String = "",
    val modernCountry: String = "",
    val place: String = "",
    val scripture: String = "",
) {
    val lat: Double get() = coords.getOrNull(0) ?: 0.0
    val lng: Double get() = coords.getOrNull(1) ?: 0.0
}

@Serializable
data class Arc(
    val key: String,
    val n: String = "",
    val name: String,
    val sub: String = "",
    val colour: String = "",
    val pal: String = "",
    val era: String = "",
    val books: List<String> = emptyList(),
)

data class RoadCatalog(
    val sites: List<Site>,
    val arcs: List<Arc>,
)

@Serializable
private data class SitesFile(
    val sites: List<Site> = emptyList(),
    val arcs: List<Arc> = emptyList(),
)

object Sites {
    val json: Json = Json {
        ignoreUnknownKeys = true
        isLenient = true
    }

    fun parse(raw: String): RoadCatalog {
        val file = json.decodeFromString(SitesFile.serializer(), raw)
        return RoadCatalog(sites = file.sites, arcs = file.arcs)
    }

    fun applyQuotes(road: RoadCatalog, quotesRaw: String): RoadCatalog {
        val root = json.parseToJsonElement(quotesRaw).jsonObject
        val quotes = (root["NKJV_QUOTES"] as? JsonObject) ?: root
        return road.copy(
            sites = road.sites.map { site ->
                val q = (quotes[site.id] as? JsonPrimitive)?.contentOrNull
                if (!q.isNullOrBlank()) site.copy(quote = q) else site
            },
        )
    }
}
