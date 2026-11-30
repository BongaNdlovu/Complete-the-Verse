package app.completetheverse.save

import android.app.Application
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import app.completetheverse.cloud.SupabaseCloudClient
import app.completetheverse.core.bank.Bank
import app.completetheverse.core.bank.TfClaim
import app.completetheverse.core.bank.Verse
import app.completetheverse.core.cloud.AppLinks
import app.completetheverse.core.cloud.Cloud
import app.completetheverse.core.cloud.FriendRace
import app.completetheverse.core.play.CloudGhost
import app.completetheverse.core.play.Ghosts
import app.completetheverse.core.play.PlayResult
import app.completetheverse.core.pilgrimage.Arc
import app.completetheverse.core.pilgrimage.Site
import app.completetheverse.core.pilgrimage.Sites
import app.completetheverse.core.records.BlitzBoardRow
import app.completetheverse.core.save.Save
import app.completetheverse.core.save.SaveBlob
import app.completetheverse.core.tablets.Tablets
import app.completetheverse.core.tablets.TabletsBank
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlin.coroutines.cancellation.CancellationException

class AppSaveViewModel(app: Application) : AndroidViewModel(app) {
    val saveRepository = DataStoreSaveRepository(app)
    val saves = SaveCoordinator(saveRepository, onLocalPersist = { scheduleCloudPush(it) })
    val cloud = SupabaseCloudClient(app, saveRepository)

    private var versesLoadJob: Job? = null
    private var tabletsLoadJob: Job? = null
    private var cloudPushJob: Job? = null
    private var loadedTranslation: String? = null

    var verses by mutableStateOf<List<Verse>>(emptyList())
        private set
    var tfClaims by mutableStateOf<List<TfClaim>>(emptyList())
        private set
    var sites by mutableStateOf<List<Site>>(emptyList())
        private set
    var arcs by mutableStateOf<List<Arc>>(emptyList())
        private set
    var verseError by mutableStateOf<String?>(null)
        private set
    var versesReady by mutableStateOf(false)
        private set
    var tablets by mutableStateOf<TabletsBank?>(null)
        private set
    var tabletsError by mutableStateOf<String?>(null)
        private set
    var tabletsReady by mutableStateOf(false)
        private set
    var saveGeneration by mutableIntStateOf(0)
        private set

    var authReady by mutableStateOf(false)
        private set
    var signedIn by mutableStateOf(false)
        private set
    var signedInEmail by mutableStateOf<String?>(null)
        private set
    var authBusy by mutableStateOf(false)
        private set
    var authStatus by mutableStateOf("")
        private set
    var pendingEmail by mutableStateOf("")
        private set
    var raceCode by mutableStateOf<String?>(null)
        private set
    var raceGhosts by mutableStateOf<List<CloudGhost>>(emptyList())
        private set

    init {
        viewModelScope.launch(Dispatchers.IO) {
            saves.loadFromDisk()
            val pending = saveRepository.pendingEmail()
            withContext(Dispatchers.Main) {
                pendingEmail = pending
                saveGeneration++
                reloadBanks()
            }
            try {
                cloud.awaitInitialization()
                val local = saves.persistMerged()
                val session = cloud.isSignedIn()
                withContext(Dispatchers.Main) {
                    authReady = true
                    signedIn = session
                    signedInEmail = cloud.currentEmail()
                }
                if (session) {
                    val synced = cloud.syncOnBoot(local)
                    saves.persistMerged(synced.save)
                    if (synced.ok) cloud.flushBlitzBest(saves.snapshot())
                    val activeTranslation = Save.translation(saves.snapshot())
                    withContext(Dispatchers.Main) {
                        signedIn = cloud.isSignedIn()
                        signedInEmail = cloud.currentEmail()
                        saveGeneration++
                        if (activeTranslation != loadedTranslation) reloadBanks()
                    }
                }
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                withContext(Dispatchers.Main) { authReady = true }
            }
        }
    }

    private fun scheduleCloudPush(@Suppress("UNUSED_PARAMETER") saved: SaveBlob) {
        cloudPushJob?.cancel()
        cloudPushJob = viewModelScope.launch(Dispatchers.IO) {
            delay(1_500L)
            if (!cloud.isSignedIn()) return@launch
            try {
                val res = cloud.pushSave(saves.snapshot())
                if (!res.ok && res.reason == "stale-revision") {
                    val synced = cloud.syncOnBoot(saves.snapshot())
                    saves.persistMerged(synced.save)
                    val activeTranslation = Save.translation(saves.snapshot())
                    withContext(Dispatchers.Main) {
                        saveGeneration++
                        if (activeTranslation != loadedTranslation) reloadBanks()
                    }
                }
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
            }
        }
    }

    private fun bankPaths(translation: String): Triple<String, String, String> {
        val prefix = if (translation == "nkjv") "content/nkjv/" else "content/"
        return Triple(prefix + "verses.json", prefix + "tablets.json", "content/sites.json")
    }

    fun reloadBanks() {
        val app = getApplication<Application>()
        val translation = Save.translation(saves.snapshot())
        loadedTranslation = translation
        val (versePath, tabletPath, sitesPath) = bankPaths(translation)
        versesLoadJob?.cancel()
        versesLoadJob = viewModelScope.launch(Dispatchers.IO) {
            try {
                val bank = app.assets.open(versePath).bufferedReader().use {
                    Bank.parse(it.readText())
                }
                val baseRoad = try {
                    app.assets.open(sitesPath).bufferedReader().use {
                        Sites.parse(it.readText())
                    }
                } catch (_: Exception) {
                    null
                }
                val road = if (baseRoad != null && translation == "nkjv") {
                    try {
                        app.assets.open("content/nkjv/sites-quotes.json").bufferedReader().use {
                            Sites.applyQuotes(baseRoad, it.readText())
                        }
                    } catch (_: Exception) {
                        baseRoad
                    }
                } else {
                    baseRoad
                }
                withContext(Dispatchers.Main) {
                    verses = bank.verses
                    tfClaims = bank.tfClaims
                    sites = road?.sites ?: emptyList()
                    arcs = road?.arcs ?: emptyList()
                    verseError = when {
                        bank.verses.isEmpty() -> "The verse bank is empty."
                        sites.isEmpty() -> "The pilgrimage road is empty."
                        else -> null
                    }
                    versesReady = true
                }
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                withContext(Dispatchers.Main) {
                    verses = emptyList()
                    tfClaims = emptyList()
                    sites = emptyList()
                    arcs = emptyList()
                    verseError = "Could not load the verse bank."
                    versesReady = true
                }
            }
        }
        tabletsLoadJob?.cancel()
        tabletsLoadJob = viewModelScope.launch(Dispatchers.IO) {
            try {
                val bank = app.assets.open(tabletPath).bufferedReader().use {
                    Tablets.parse(it.readText())
                }
                withContext(Dispatchers.Main) {
                    tablets = bank
                    tabletsError = if (bank.chapters.isEmpty()) "The tablet hall is empty." else null
                    tabletsReady = true
                }
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                withContext(Dispatchers.Main) {
                    tablets = null
                    tabletsError = "Could not load the tablet hall."
                    tabletsReady = true
                }
            }
        }
    }

    fun chooseTranslation(key: String) {
        val next = Save.chooseTranslation(saves.snapshot(), key)
        saves.persistAsync(next)
        saveGeneration++
        reloadBanks()
    }

    fun sendCode(email: String) {
        if (authBusy) return
        viewModelScope.launch {
            authBusy = true
            authStatus = ""
            try {
                val res = cloud.signInWithEmail(email)
                pendingEmail = email.trim()
                authStatus = Cloud.authNotice(if (res.ok) "sent" else res.reason)
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                authStatus = Cloud.authNotice("unavailable")
            } finally {
                authBusy = false
            }
        }
    }

    fun verify(email: String, otp: String) {
        if (authBusy) return
        viewModelScope.launch {
            authBusy = true
            authStatus = ""
            try {
                val res = cloud.verifyOtp(email, otp)
                if (res.ok) {
                    val synced = cloud.syncOnBootAndFlush(saves.snapshot())
                    saves.persistMerged(synced)
                    signedIn = cloud.isSignedIn()
                    signedInEmail = cloud.currentEmail()
                    saveGeneration++
                    if (Save.translation(saves.snapshot()) != loadedTranslation) reloadBanks()
                }
                authStatus = Cloud.authNotice(if (res.ok) "verified" else res.reason)
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                authStatus = Cloud.authNotice("unavailable")
            } finally {
                authBusy = false
            }
        }
    }

    fun signOut() {
        if (authBusy) return
        cloudPushJob?.cancel()
        cloudPushJob = null
        viewModelScope.launch {
            authBusy = true
            try {
                cloud.signOut()
            } finally {
                signedIn = false
                signedInEmail = null
                authStatus = ""
                authBusy = false
            }
        }
    }

    fun clearAuthStatus() {
        authStatus = ""
    }

    suspend fun fetchBlitzBoard(limit: Int = 25): List<BlitzBoardRow> =
        if (cloud.isSignedIn()) cloud.fetchBlitzBoard(limit) else emptyList()

    fun handleLaunchUri(raw: String?) {
        if (raw.isNullOrBlank()) return
        FriendRace.parseRaceCodeFromUrl(raw)?.let { raceCode = it }
        if (AppLinks.looksLikeAuth(raw)) handleAuthUrl(raw)
    }

    fun completeAuthFromUrl(url: String) = handleAuthUrl(url)

    fun flushGhost(mode: String, siteId: String?, result: PlayResult) = upsertRunGhost(mode, siteId, result)

    fun handleAuthUrl(url: String) {
        if (authBusy) return
        viewModelScope.launch {
            authBusy = true
            authStatus = ""
            try {
                val res = cloud.completeAuthFromUrl(url)
                if (res.ok) {
                    val synced = cloud.syncOnBootAndFlush(saves.snapshot())
                    saves.persistMerged(synced)
                    signedIn = cloud.isSignedIn()
                    signedInEmail = cloud.currentEmail()
                    saveGeneration++
                    if (Save.translation(saves.snapshot()) != loadedTranslation) reloadBanks()
                }
                authStatus = Cloud.authNotice(if (res.ok) "verified" else res.reason)
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                authStatus = Cloud.authNotice("unavailable")
            } finally {
                authBusy = false
            }
        }
    }

    fun upsertRunGhost(mode: String, siteId: String?, result: PlayResult) {
        viewModelScope.launch {
            if (!cloud.isSignedIn()) return@launch
            val cloudMode = Ghosts.cloudMode(mode) ?: return@launch
            if (cloudMode != "trial" && cloudMode != "pilgrimage" && cloudMode != "blitz") return@launch
            val record = Ghosts.recordOf(result.save, mode, siteId) ?: return@launch
            val endP = record.samples.lastOrNull()?.p ?: 0.0
            val meta = buildJsonObject {
                if (!siteId.isNullOrEmpty()) put("siteId", siteId)
                put("campaign", mode == "trial")
            }
            try {
                cloud.upsertGhost(
                    mode = cloudMode,
                    runKey = Ghosts.cloudRunKey(mode, siteId),
                    bestScore = record.score,
                    timeline = Ghosts.timelineJson(record.samples, record.totalMs, endP),
                    meta = meta,
                )
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
            }
        }
    }

    fun pollRace() {
        val code = raceCode ?: return
        viewModelScope.launch {
            try {
                raceGhosts = cloud.fetchGhosts("live", code, 10)
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
            }
        }
    }
}
