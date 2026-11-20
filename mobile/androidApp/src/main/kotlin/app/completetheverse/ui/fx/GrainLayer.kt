package app.completetheverse.ui.fx

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.State
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PointMode
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.unit.dp
import app.completetheverse.ui.theme.LocalVisualProfile
import kotlin.random.Random

@Composable
fun GrainLayer(modifier: Modifier = Modifier) {
    val profile = LocalVisualProfile.current
    if (profile.quality == "low") return
    val grainAlpha = when {
        profile.isReduced -> 0.08f
        profile.isCalm -> 0.05f
        profile.quality == "balanced" -> 0.06f
        else -> 0.11f
    }
    if (grainAlpha <= 0f) return
    val animateGrain = !profile.isReduced && !profile.isCalm
    if (animateGrain) {
        val transition = rememberInfiniteTransition(label = "grain")
        val phase = transition.animateFloat(
            initialValue = 0f,
            targetValue = 4f,
            animationSpec = infiniteRepeatable(
                animation = tween(850, easing = LinearEasing),
                repeatMode = RepeatMode.Restart,
            ),
            label = "grain-phase",
        )
        val seed = remember(phase) { derivedStateOf { phase.value.toInt().coerceIn(0, 3) } }
        GrainCanvas(intensity = grainAlpha, seed = seed, modifier = modifier)
    } else {
        GrainCanvas(intensity = grainAlpha, seed = null, modifier = modifier)
    }
}

@Composable
private fun GrainCanvas(intensity: Float, seed: State<Int>?, modifier: Modifier = Modifier) {
    Spacer(
        modifier.fillMaxSize().drawWithCache {
            val step = 7.dp.toPx()
            val speckle = Color.White.copy(alpha = 0.55f * intensity)
            val width = size.width
            val height = size.height
            val count = if (seed == null) 1 else 4
            val frames = List(count) { s ->
                val rng = Random(s * 9973 + 13)
                buildList {
                    var x = 0f
                    while (x < width) {
                        var y = 0f
                        while (y < height) {
                            if (rng.nextFloat() > 0.78f) {
                                add(
                                    Offset(
                                        x + rng.nextFloat() * step,
                                        y + rng.nextFloat() * step,
                                    ),
                                )
                            }
                            y += step
                        }
                        x += step
                    }
                }
            }
            onDrawBehind {
                drawPoints(
                    points = frames[seed?.value ?: 0],
                    pointMode = PointMode.Points,
                    color = speckle,
                    strokeWidth = 1.4f,
                    cap = StrokeCap.Round,
                )
            }
        },
    )
}
