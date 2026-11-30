package app.completetheverse.ui

import android.provider.Settings
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import app.completetheverse.core.bank.TfClaim
import app.completetheverse.core.bank.Verse
import app.completetheverse.core.characters.Scholars
import app.completetheverse.core.cloud.Cloud
import app.completetheverse.core.pilgrimage.Arc
import app.completetheverse.core.pilgrimage.Pilgrimage
import app.completetheverse.core.pilgrimage.Site
import app.completetheverse.core.pilgrimage.Artifacts
import app.completetheverse.core.play.Modes
import app.completetheverse.core.records.BlitzBoardRow
import app.completetheverse.core.records.Records
import app.completetheverse.core.save.Save
import app.completetheverse.core.save.SaveBlob
import app.completetheverse.core.seals.Seals
import app.completetheverse.core.study.Study
import app.completetheverse.core.tablets.TabletsBank
import app.completetheverse.save.SaveCoordinator
import app.completetheverse.ui.components.HallToast
import app.completetheverse.ui.components.QuitDialog
import app.completetheverse.core.play.PlayResult
import app.completetheverse.ui.audio.CtvSound
import app.completetheverse.ui.audio.LocalCtvSound
import app.completetheverse.ui.beat.BeatRoute
import app.completetheverse.ui.hall.ComingSoonScreen
import app.completetheverse.ui.edition.EditionPickScreen
import app.completetheverse.ui.hall.HallScreen
import app.completetheverse.ui.hall.MENU_ORDER
import app.completetheverse.ui.hall.MODES
import app.completetheverse.ui.hall.PLAYABLE_MODE_KEYS
import app.completetheverse.ui.intro.BootSplash
import app.completetheverse.ui.intro.IntroScreen
import app.completetheverse.ui.lessons.LessonsRoute
import app.completetheverse.ui.pilgrimage.PilgrimageRoute
import app.completetheverse.ui.play.ModeRoute
import app.completetheverse.ui.practice.PracticeRoute
import app.completetheverse.ui.profile.CharacterPickScreen
import app.completetheverse.ui.records.RecordsScreen
import app.completetheverse.ui.relics.RelicsScreen
import app.completetheverse.ui.seals.SealsScreen
import app.completetheverse.ui.settings.CtvSettings
import app.completetheverse.ui.settings.SettingsScreen
import app.completetheverse.ui.settings.SettingsStore
import app.completetheverse.ui.study.StudyRoute
import app.completetheverse.ui.tablets.TabletsRoute
import app.completetheverse.ui.theme.CtvColors
import app.completetheverse.ui.theme.LocalVisualProfile
import app.completetheverse.ui.theme.VisualProfile
import kotlinx.coroutines.delay
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.doubleOrNull

private sealed interface CtvScreen {
    data object Boot : CtvScreen
    data object Intro : CtvScreen
    data class CharacterPick(val fromSettings: Boolean) : CtvScreen
    data object SignIn : CtvScreen
    data object Hall : CtvScreen
    data object Settings : CtvScreen
    data object EditionPick : CtvScreen
    data object Practice : CtvScreen
    data class Mode(val key: String) : CtvScreen
    data object Pilgrimage : CtvScreen
    data object Tablets : CtvScreen
    data object Study : CtvScreen
    data object Relics : CtvScreen
    data object Seals : CtvScreen
    data object Records : CtvScreen
    data class Lessons(val fromSettings: Boolean) : CtvScreen
    data object Beat : CtvScreen
    data class ComingSoon(val kick: String, val title: String) : CtvScreen
}

private val CtvScreenSaver = Saver<CtvScreen, String>(
    save = { screen ->
        when (screen) {
            CtvScreen.Boot -> "boot"
            CtvScreen.Intro -> "intro"
            is CtvScreen.CharacterPick -> if (screen.fromSettings) "pick-set" else "pick"
            CtvScreen.SignIn -> "signin"
            CtvScreen.Hall -> "hall"
            CtvScreen.Settings -> "settings"
            CtvScreen.EditionPick -> "edition"
            CtvScreen.Practice -> "practice"
            is CtvScreen.Mode -> "mode\u001f${screen.key}"
            CtvScreen.Pilgrimage -> "pilgrimage"
            CtvScreen.Tablets -> "tablets"
            CtvScreen.Study -> "study"
            CtvScreen.Relics -> "relics"
            CtvScreen.Seals -> "seals"
            CtvScreen.Records -> "records"
            is CtvScreen.Lessons -> if (screen.fromSettings) "lessons-set" else "lessons"
            CtvScreen.Beat -> "beat"
            is CtvScreen.ComingSoon -> "soon\u001f${screen.kick}\u001f${screen.title}"
        }
    },
    restore = { saved ->
        val parts = saved.split('\u001f')
        when (parts[0]) {
            "boot" -> CtvScreen.Boot
            "intro" -> CtvScreen.Intro
            "pick" -> CtvScreen.CharacterPick(false)
            "pick-set" -> CtvScreen.CharacterPick(true)
            "signin" -> CtvScreen.SignIn
            "settings" -> CtvScreen.Settings
            "edition" -> CtvScreen.EditionPick
            "practice" -> CtvScreen.Practice
            "mode" -> CtvScreen.Mode(parts.getOrElse(1) { "trial" })
            "pilgrimage" -> CtvScreen.Pilgrimage
            "tablets" -> CtvScreen.Tablets
            "study" -> CtvScreen.Study
            "relics" -> CtvScreen.Relics
            "seals" -> CtvScreen.Seals
            "records" -> CtvScreen.Records
            "lessons" -> CtvScreen.Lessons(false)
            "lessons-set" -> CtvScreen.Lessons(true)
            "beat" -> CtvScreen.Beat
            "soon" -> CtvScreen.ComingSoon(
                parts.getOrElse(1) { "" },
                parts.getOrElse(2) { "" },
            )
            else -> CtvScreen.Hall
        }
    },
)

data class CloudUi(
    val ready: Boolean,
    val signedIn: Boolean,
    val email: String?,
    val busy: Boolean,
    val status: String,
    val pendingEmail: String,
    val configured: Boolean = Cloud.configured(),
)

@Composable
fun CtvApp(
    settingsStore: SettingsStore,
    saves: SaveCoordinator,
    verses: List<Verse>,
    tfClaims: List<TfClaim> = emptyList(),
    sites: List<Site> = emptyList(),
    arcs: List<Arc> = emptyList(),
    versesReady: Boolean,
    verseError: String?,
    tablets: TabletsBank?,
    tabletsReady: Boolean,
    tabletsError: String?,
    saveGeneration: Int,
    cloudUi: CloudUi,
    onSendCode: (String) -> Unit,
    onVerify: (email: String, otp: String) -> Unit,
    onSignOut: () -> Unit,
    onQuit: () -> Unit,
    onBlitzScore: (SaveBlob) -> Unit = {},
    onFetchBlitzBoard: suspend (Int) -> List<BlitzBoardRow> = { emptyList() },
    raceCode: String? = null,
    onGhostFinish: (mode: String, siteId: String?, result: PlayResult) -> Unit = { _, _, _ -> },
    onChooseTranslation: (String) -> Unit = {},
) {
    var screen by rememberSaveable(stateSaver = CtvScreenSaver) {
        mutableStateOf<CtvScreen>(CtvScreen.Boot)
    }
    var settings by remember { mutableStateOf(settingsStore.load()) }
    var showQuit by rememberSaveable { mutableStateOf(false) }
    var toast by rememberSaveable { mutableStateOf<String?>(null) }
    var email by rememberSaveable { mutableStateOf("") }
    var otp by rememberSaveable { mutableStateOf("") }

    LaunchedEffect(raceCode) {
        val code = raceCode ?: return@LaunchedEffect
        toast = "Race code $code — live friend race is not in this build."
    }

    LaunchedEffect(cloudUi.pendingEmail) {
        if (email.isEmpty() && cloudUi.pendingEmail.isNotEmpty()) {
            email = cloudUi.pendingEmail
        }
    }

    LaunchedEffect(saveGeneration) {
        if (saveGeneration == 0) return@LaunchedEffect
        screen = reconcileOnboarding(screen, saves.snapshot())
        val hydrated = settingsFromSave(saves.snapshot(), settings)
        settings = hydrated
        settingsStore.save(hydrated)
    }

    fun persistSettings(next: CtvSettings) {
        settings = next
        settingsStore.save(next)
        if (saveGeneration == 0) return
        val defaults = Save.settingsOf(Save.DEFAULT)
        val pairs = buildList<Pair<String, JsonElement>> {
            add("quality" to JsonPrimitive(next.quality))
            add("motion" to JsonPrimitive(next.motion))
            add("reduced" to JsonPrimitive(next.reduced))
            add("qualityLocked" to JsonPrimitive(next.qualityLocked))
            add("haptics" to JsonPrimitive(next.haptics))
            add("music" to JsonPrimitive(next.music.toDouble()))
            add("sfx" to JsonPrimitive(next.sfx.toDouble()))
            if (defaults.containsKey("musicMute")) add("musicMute" to JsonPrimitive(next.musicMute))
            if (defaults.containsKey("sfxMute")) add("sfxMute" to JsonPrimitive(next.sfxMute))
        }
        saves.persistAsync(Save.patchSet(saves.snapshot(), *pairs.toTypedArray()))
    }

    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val sound = remember { CtvSound(context) }
    DisposableEffect(sound) { onDispose { sound.release() } }
    DisposableEffect(sound, lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_PAUSE, Lifecycle.Event.ON_STOP -> sound.onBackground()
                Lifecycle.Event.ON_RESUME -> sound.onForeground()
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }
    LaunchedEffect(settings) { sound.apply(settings) }
    val systemReduced = remember(context) {
        try {
            Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f ||
                Settings.Global.getFloat(context.contentResolver, Settings.Global.TRANSITION_ANIMATION_SCALE, 1f) == 0f
        } catch (_: Exception) {
            false
        }
    }
    val visualProfile = remember(settings.quality, settings.motion, settings.reduced, systemReduced) {
        VisualProfile(
            quality = settings.quality,
            motion = settings.motion,
            reduced = settings.reduced,
            systemReduced = systemReduced,
        )
    }

    fun finishIntro() {
        if (saveGeneration == 0) return
        val next = Save.markIntroPlayed(saves.snapshot())
        saves.persistAsync(next)
        screen = when {
            !Save.translationChosen(next) -> CtvScreen.EditionPick
            !Save.profileReady(next) -> CtvScreen.CharacterPick(false)
            else -> CtvScreen.Hall
        }
    }

    fun afterHallBack() {
        screen = CtvScreen.Hall
    }

    val introActive = saveGeneration > 0 && screen is CtvScreen.Intro
    BackHandler(enabled = !introActive && (saveGeneration == 0 || screen !is CtvScreen.Hall || showQuit)) {
        when {
            showQuit -> showQuit = false
            saveGeneration == 0 || screen is CtvScreen.Boot -> showQuit = true
            screen is CtvScreen.CharacterPick -> {
                val pick = screen as CtvScreen.CharacterPick
                if (pick.fromSettings) screen = CtvScreen.Settings else showQuit = true
            }
            screen is CtvScreen.Lessons -> {
                val lessons = screen as CtvScreen.Lessons
                screen = if (lessons.fromSettings) CtvScreen.Settings else CtvScreen.Hall
            }
            else -> afterHallBack()
        }
    }

    val save = saves.snapshot()
    val scholar = Scholars.resolve(Save.scholarId(save))
    val playerName = Save.playerName(save)
    val chipLabel = cloudChipLabel(
        ready = cloudUi.ready,
        signedIn = cloudUi.signedIn,
        email = cloudUi.email,
        playerName = playerName,
        configured = cloudUi.configured,
    )

    CompositionLocalProvider(
        LocalVisualProfile provides visualProfile,
        LocalCtvSound provides sound,
    ) {
    Box(
        Modifier
            .fillMaxSize()
            .background(CtvColors.inkAlt),
    ) {
        when (val current = if (saveGeneration == 0) CtvScreen.Boot else screen) {
            CtvScreen.Boot -> BootSplash()
            CtvScreen.Intro -> IntroScreen(onFinished = { finishIntro() })
            CtvScreen.EditionPick -> EditionPickScreen(
                onPick = { key ->
                    if (saveGeneration == 0) return@EditionPickScreen
                    onChooseTranslation(key)
                    val next = saves.snapshot()
                    screen = when {
                        !Save.profileReady(next) -> CtvScreen.CharacterPick(false)
                        !Save.tutorialDone(next) -> CtvScreen.Lessons(false)
                        else -> CtvScreen.Hall
                    }
                },
            )
            is CtvScreen.CharacterPick -> CharacterPickScreen(
                initialName = playerName,
                initialScholarId = scholar.id,
                fromSettings = current.fromSettings,
                onConfirm = { name, scholarId ->
                    if (saveGeneration == 0) return@CharacterPickScreen
                    val next = Save.commitProfile(saves.snapshot(), name, scholarId)
                    saves.persistAsync(next)
                    screen = when {
                        current.fromSettings -> CtvScreen.Settings
                        !Save.tutorialDone(next) -> CtvScreen.Lessons(false)
                        else -> CtvScreen.Hall
                    }
                },
                onBack = if (current.fromSettings) {
                    { screen = CtvScreen.Settings }
                } else {
                    null
                },
            )
            CtvScreen.SignIn -> SignInScreen(
                email = email,
                otp = otp,
                status = cloudUi.status,
                busy = cloudUi.busy || !cloudUi.ready,
                signedIn = cloudUi.ready && cloudUi.signedIn,
                signedInEmail = cloudUi.email,
                onEmailChange = { email = it },
                onOtpChange = { otp = it },
                onSendCode = {
                    if (!cloudUi.busy && cloudUi.ready && email.isNotBlank()) onSendCode(email)
                },
                onVerify = {
                    if (!cloudUi.busy && cloudUi.ready && otp.length == 6) onVerify(email, otp)
                },
                onSignOut = {
                    if (!cloudUi.busy && cloudUi.ready) onSignOut()
                },
                onBack = { afterHallBack() },
            )
            CtvScreen.Hall -> {
                val pilgrim = if (sites.isEmpty()) null else Pilgrimage(sites, arcs, verses)
                val road = pilgrim?.overview(Pilgrimage.fromSave(save))
                val due = Study.dueCount(verses, save)
                val stats = Records.stats(save)
                val sealsGot = Seals.earnedCount(save)
                val sealsTot = Seals.count()
                val roadLine = when {
                    road == null -> "The road is loading"
                    road.complete -> "Road complete · Ur to Patmos"
                    else -> "${road.cleared} of ${road.total} sites · next: ${road.current?.name ?: "Ur"}"
                }
                val footerLine = if (stats.runs > 0) {
                    "${stats.runs} runs · ${stats.correct} verses kept · $sealsGot/$sealsTot seals" +
                        if (due > 0) " · $due due for review" else " · nothing due"
                } else {
                    "all 66 books · " + Save.translationName(save)
                }
                val pills = buildMap<String, String> {
                    if (Modes.dailyAlreadyRecorded(save)) put("daily", "Done") else put("daily", "Today")
                    if (due > 0) put("practice", "$due due")
                    if (road != null) {
                        put("pilgrimage", if (road.complete) "Road walked" else "${road.cleared} / ${road.total}")
                    }
                    val best = save["best"] as? JsonObject
                    listOf("blitz", "trial", "endless", "recall").forEach { k ->
                        val n = (best?.get(k) as? JsonPrimitive)?.content?.toIntOrNull() ?: 0
                        if (n > 0) put(k, "Best $n")
                    }
                }
                HallScreen(
                translationLabel = Save.translationName(save),
                onMode = { mode ->
                    when {
                        mode.key == "beat" -> screen = CtvScreen.Beat
                        mode.key == "practice" -> screen = CtvScreen.Practice
                        mode.key == "pilgrimage" -> screen = CtvScreen.Pilgrimage
                        mode.key == "tablets" -> screen = CtvScreen.Tablets
                        mode.key in PLAYABLE_MODE_KEYS -> screen = CtvScreen.Mode(mode.key)
                        else -> screen = CtvScreen.ComingSoon(mode.kick, mode.name)
                    }
                },
                onDigitKey = { idx ->
                    val mode = MENU_ORDER.getOrNull(idx)?.let { MODES[it] } ?: return@HallScreen
                    when {
                        mode.key == "beat" -> screen = CtvScreen.Beat
                        mode.key == "practice" -> screen = CtvScreen.Practice
                        mode.key == "pilgrimage" -> screen = CtvScreen.Pilgrimage
                        mode.key == "tablets" -> screen = CtvScreen.Tablets
                        mode.key in PLAYABLE_MODE_KEYS -> screen = CtvScreen.Mode(mode.key)
                        else -> screen = CtvScreen.ComingSoon(mode.kick, mode.name)
                    }
                },
                onSubnav = { item ->
                    when (item.id) {
                        "settings" -> screen = CtvScreen.Settings
                        "quit" -> showQuit = true
                        "study" -> screen = CtvScreen.Study
                        "relics" -> screen = CtvScreen.Relics
                        "seals" -> screen = CtvScreen.Seals
                        "records" -> screen = CtvScreen.Records
                        "lessons" -> screen = CtvScreen.Lessons(false)
                        else -> screen = CtvScreen.ComingSoon(item.kick, item.title)
                    }
                },
                cloudLabel = chipLabel,
                cloudDim = !(cloudUi.ready && cloudUi.signedIn),
                showSignIn = cloudUi.ready && cloudUi.configured && !cloudUi.signedIn,
                onCloud = { screen = CtvScreen.SignIn },
                roadLine = roadLine,
                dueCount = due,
                onReviewDue = { screen = CtvScreen.Practice },
                footerLine = footerLine,
                pills = pills,
            )
            }
            CtvScreen.Settings -> SettingsScreen(
                settings = settings,
                scholarShort = scholar.short,
                scholarHint = "${scholar.name} — your scholar. Portrait on the menu; they walk the map.",
                translation = Save.translation(save),
                onChange = { next ->
                    persistSettings(
                        if (next.quality != settings.quality) next.copy(qualityLocked = true) else next,
                    )
                },
                onChangeAvatar = {
                    if (saveGeneration == 0) return@SettingsScreen
                    screen = CtvScreen.CharacterPick(true)
                },
                onLessons = { screen = CtvScreen.Lessons(true) },
                onChangeTranslation = { key ->
                    if (saveGeneration == 0) return@SettingsScreen
                    onChooseTranslation(key)
                },
                onBack = { screen = CtvScreen.Hall },
            )
            CtvScreen.Practice -> PracticeRoute(
                verses = verses,
                versesReady = versesReady,
                verseError = verseError,
                saveGeneration = saveGeneration,
                saves = saves,
                onExit = { screen = CtvScreen.Hall },
            )
            is CtvScreen.Mode -> ModeRoute(
                modeKey = current.key,
                verses = verses,
                versesReady = versesReady,
                verseError = verseError,
                tfClaims = tfClaims,
                saveGeneration = saveGeneration,
                saves = saves,
                onExit = { screen = CtvScreen.Hall },
                onBlitzScore = onBlitzScore,
                onGhostFinish = onGhostFinish,
            )
            CtvScreen.Pilgrimage -> PilgrimageRoute(
                sites = sites,
                arcs = arcs,
                verses = verses,
                tfClaims = tfClaims,
                versesReady = versesReady,
                verseError = verseError,
                saveGeneration = saveGeneration,
                saves = saves,
                onExit = { screen = CtvScreen.Hall },
                onGhostFinish = onGhostFinish,
            )
            CtvScreen.Tablets -> TabletsRoute(
                bank = tablets,
                bankReady = tabletsReady,
                loadError = tabletsError,
                saveGeneration = saveGeneration,
                saves = saves,
                reducedMotion = visualProfile.isReduced,
                quality = settings.quality,
                onExit = { screen = CtvScreen.Hall },
            )
            CtvScreen.Study -> StudyRoute(
                verses = verses,
                versesReady = versesReady,
                verseError = verseError,
                saves = saves,
                onExit = { screen = CtvScreen.Hall },
            )
            CtvScreen.Relics -> RelicsScreen(
                store = Artifacts.fromSave(save),
                sites = sites,
                onBack = { screen = CtvScreen.Hall },
            )
            CtvScreen.Seals -> SealsScreen(
                save = save,
                onBack = { screen = CtvScreen.Hall },
            )
            CtvScreen.Records -> RecordsScreen(
                save = save,
                signedIn = cloudUi.ready && cloudUi.signedIn,
                onFetchBlitzBoard = onFetchBlitzBoard,
                onBack = { screen = CtvScreen.Hall },
            )
            is CtvScreen.Lessons -> LessonsRoute(
                verses = verses,
                saves = saves,
                onExit = {
                    screen = if (current.fromSettings) CtvScreen.Settings else CtvScreen.Hall
                },
            )
            CtvScreen.Beat -> BeatRoute(
                incoming = MODES["beat"]?.incoming == true,
                onBack = { screen = CtvScreen.Hall },
            )
            is CtvScreen.ComingSoon -> ComingSoonScreen(
                kick = current.kick,
                title = current.title,
                onBack = { screen = CtvScreen.Hall },
            )
        }
        if (showQuit) {
            QuitDialog(
                onConfirm = onQuit,
                onDismiss = { showQuit = false },
            )
        }
        val message = toast
        if (message != null) {
            HallToast(
                text = message,
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = 28.dp),
            )
            LaunchedEffect(message) {
                delay(2600)
                if (toast == message) toast = null
            }
        }
    }
    }
}

private fun settingsFromSave(save: SaveBlob, fallback: CtvSettings = CtvSettings()): CtvSettings {
    val set = Save.settingsOf(save)
    fun has(key: String) = set.containsKey(key)
    val reducedFlag = if (has("reduced")) Save.boolSet(save, "reduced") else fallback.reduced
    val motion = if (has("motion")) {
        Save.stringSet(save, "motion").ifBlank { if (reducedFlag) "reduced" else "full" }
    } else if (has("reduced") && reducedFlag) {
        "reduced"
    } else {
        fallback.motion
    }
    val reduced = reducedFlag || motion == "reduced"
    return CtvSettings(
        quality = if (has("quality")) Save.stringSet(save, "quality", fallback.quality).ifBlank { fallback.quality } else fallback.quality,
        reduced = reduced,
        motion = motion,
        qualityLocked = if (has("qualityLocked")) Save.boolSet(save, "qualityLocked") else fallback.qualityLocked,
        haptics = if (has("haptics")) (set["haptics"] as? JsonPrimitive)?.booleanOrNull ?: fallback.haptics else fallback.haptics,
        music = if (has("music")) (set["music"] as? JsonPrimitive)?.doubleOrNull?.toFloat() ?: fallback.music else fallback.music,
        sfx = if (has("sfx")) (set["sfx"] as? JsonPrimitive)?.doubleOrNull?.toFloat() ?: fallback.sfx else fallback.sfx,
        musicMute = if (has("musicMute")) Save.boolSet(save, "musicMute") else fallback.musicMute,
        sfxMute = if (has("sfxMute")) Save.boolSet(save, "sfxMute") else fallback.sfxMute,
    )
}

private fun reconcileOnboarding(current: CtvScreen, save: SaveBlob): CtvScreen {
    if (!Save.introPlayed(save)) return CtvScreen.Intro
    if (!Save.translationChosen(save)) return CtvScreen.EditionPick
    if (!Save.profileReady(save)) return CtvScreen.CharacterPick(false)
    return when (current) {
        CtvScreen.Boot, CtvScreen.Intro, CtvScreen.EditionPick -> CtvScreen.Hall
        is CtvScreen.CharacterPick -> if (current.fromSettings) current else CtvScreen.Hall
        else -> current
    }
}

internal fun cloudChipLabel(
    ready: Boolean,
    signedIn: Boolean,
    email: String?,
    playerName: String,
    configured: Boolean,
): String {
    if (!configured) return "Local only"
    if (ready && signedIn) {
        val name = playerName.trim()
        return name.ifEmpty { email?.ifBlank { null } ?: "Synced" }
    }
    return if (ready) "Cloud ready" else "Local only"
}
