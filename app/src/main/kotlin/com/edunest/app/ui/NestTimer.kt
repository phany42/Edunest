package com.edunest.app.ui

import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import kotlin.math.sin

private const val TWIGS = 84

/** A nest that is woven twig by twig as the session goes on. [done] runs from 0 to 1. */
@Composable
fun NestTimer(done: Float, modifier: Modifier = Modifier) {
    Canvas(modifier) {
        val placed = done * TWIGS
        val band = size.minDimension * 0.11f
        repeat(TWIGS) { i ->
            // Fixed pseudo-random offsets, so each twig keeps its place from frame to frame.
            val a = noise(i, 12.9898f)
            val b = noise(i, 78.233f)
            val c = noise(i, 37.719f)
            val inset = band * a + 4.dp.toPx()
            val shift = Offset((b - 0.5f) * band * 0.6f, (c - 0.5f) * band * 0.6f)
            val built = i < placed
            drawArc(
                color = if (!built) Color.White.copy(alpha = 0.13f) else if (i % 4 == 0) Lagoon else Marigold,
                startAngle = -90f + 360f * i / TWIGS + (b - 0.5f) * 8f,
                sweepAngle = 24f + 26f * c,
                useCenter = false,
                topLeft = Offset(inset, inset) + shift,
                size = Size(size.width - 2 * inset, size.height - 2 * inset),
                style = Stroke(width = (2f + 2.2f * b).dp.toPx(), cap = StrokeCap.Round),
            )
        }
    }
}

private fun noise(i: Int, seed: Float): Float {
    val value = sin((i + 1) * seed) * 43758.547f
    return value - kotlin.math.floor(value)
}
