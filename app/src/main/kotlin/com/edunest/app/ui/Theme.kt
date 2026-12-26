package com.edunest.app.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.edunest.app.R

val Peacock = Color(0xFF0B4F5C)
val Marigold = Color(0xFFF4A620)
val Lagoon = Color(0xFF8FC9C4)
val Mist = Color(0xFFEDF4F3)
val Ink = Color(0xFF0C2A31)
val Slate = Color(0xFF4A666C)

/** Anek Telugu covers both English and Telugu, so the app keeps one look in either language. */
private val Anek = FontFamily(
    Font(R.font.anek_telugu_400, FontWeight.Normal),
    Font(R.font.anek_telugu_700, FontWeight.Bold),
)

private val colors = lightColorScheme(
    primary = Peacock,
    onPrimary = Color.White,
    secondary = Marigold,
    onSecondary = Ink,
    background = Mist,
    onBackground = Ink,
    surface = Mist,
    onSurface = Ink,
    onSurfaceVariant = Slate,
    surfaceContainerHigh = Color.White,
    outline = Lagoon,
    outlineVariant = Lagoon,
)

private fun style(size: Int, line: Int, weight: FontWeight = FontWeight.Normal) =
    TextStyle(fontFamily = Anek, fontSize = size.sp, lineHeight = line.sp, fontWeight = weight)

private val type = Typography(
    displayLarge = style(76, 80, FontWeight.Bold),
    headlineLarge = style(34, 38, FontWeight.Bold),
    headlineSmall = style(24, 30, FontWeight.Bold),
    titleMedium = style(19, 25, FontWeight.Bold),
    bodyLarge = style(18, 25),
    bodyMedium = style(16, 22),
    labelLarge = style(18, 24, FontWeight.Bold),
)

@Composable
fun EduNestTheme(content: @Composable () -> Unit) =
    MaterialTheme(colorScheme = colors, typography = type, content = content)
