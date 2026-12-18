package com.closer.ldr

import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.browser.customtabs.CustomTabColorSchemeParams
import androidx.browser.customtabs.CustomTabsIntent
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private data class FeatureTile(
    val emoji: String,
    val title: String,
    val subtitle: String,
    val tab: String,
    val tint: Color
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                CloserHubScreen(
                    onOpenTab = { tab -> openCloserTab(tab) }
                )
            }
        }
    }

    private fun openCloserTab(tab: String?) {
        val base = BuildConfig.APP_URL.trimEnd('/')
        val url = if (tab.isNullOrBlank() || tab == "home") base else "$base/?tab=$tab"
        val colors = CustomTabColorSchemeParams.Builder()
            .setToolbarColor(0xFFFFF8F5.toInt())
            .setNavigationBarColor(0xFFFFF8F5.toInt())
            .build()
        val intent = CustomTabsIntent.Builder()
            .setDefaultColorSchemeParams(colors)
            .setShowTitle(true)
            .build()
        intent.launchUrl(this, Uri.parse(url))
    }
}

@Composable
private fun CloserHubScreen(onOpenTab: (String?) -> Unit) {
    val features = listOf(
        FeatureTile("💌", "Notes & Doodle", "Live sticky wall & canvas", "notes", Color(0xFFFFF0F4)),
        FeatureTile("🎮", "Live Games", "Tic-Tac-Toe, Connect 4 & more", "games", Color(0xFFF3EEFF)),
        FeatureTile("💗", "Heartbeat Pings", "Dual clocks & miss-you nudges", "home", Color(0xFFFFF4EC)),
        FeatureTile("🔒", "Daily Prompt", "Answer to unlock theirs", "us", Color(0xFFEEF6F4)),
        FeatureTile("✈️", "Countdown", "Reunion timer & milestones", "us", Color(0xFFFFF0F4)),
        FeatureTile("🎬", "Bucket List", "Watchlist & date ideas", "us", Color(0xFFF3EEFF)),
        FeatureTile("📸", "Polaroid Jar", "Cute pastel memory cards", "memories", Color(0xFFFFF7E8)),
    )

    val infiniteTransition = rememberInfiniteTransition(label = "heart")
    val heartScale by infiniteTransition.animateFloat(
        initialValue = 0.96f,
        targetValue = 1.07f,
        animationSpec = infiniteRepeatable(
            animation = tween(1200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "scale"
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(Color(0xFFFFEFF3), Color(0xFFFFF8F5), Color(0xFFF4F0FF))
                )
            )
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 20.dp, vertical = 28.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Spacer(modifier = Modifier.height(12.dp))

            Box(
                modifier = Modifier
                    .scale(heartScale)
                    .size(74.dp)
                    .clip(RoundedCornerShape(24.dp))
                    .background(
                        Brush.linearGradient(
                            colors = listOf(Color(0xFFE56B8A), Color(0xFFF28C82))
                        )
                    ),
                contentAlignment = Alignment.Center
            ) {
                Text(text = "💗", fontSize = 34.sp)
            }

            Spacer(modifier = Modifier.height(16.dp))

            Text(
                text = "Closer",
                fontSize = 34.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFF34222E)
            )
            Text(
                text = "Together across the miles",
                fontSize = 14.sp,
                color = Color(0xFF7C6372)
            )

            Spacer(modifier = Modifier.height(22.dp))

            Button(
                onClick = { onOpenTab("home") },
                shape = RoundedCornerShape(20.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFE56B8A)),
                contentPadding = PaddingValues(vertical = 15.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = "Open Closer Live Space ✨",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )
            }

            Spacer(modifier = Modifier.height(22.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.Start
            ) {
                Text(
                    text = "JUMP RIGHT IN",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.4.sp,
                    color = Color(0xFF9B7A8B)
                )
            }

            Spacer(modifier = Modifier.height(10.dp))

            LazyVerticalGrid(
                columns = GridCells.Fixed(2),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.weight(1f)
            ) {
                items(features) { tile ->
                    Surface(
                        shape = RoundedCornerShape(24.dp),
                        color = Color.White.copy(alpha = 0.94f),
                        shadowElevation = 2.dp,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onOpenTab(tile.tab) }
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Box(
                                modifier = Modifier
                                    .size(40.dp)
                                    .clip(CircleShape)
                                    .background(tile.tint),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(text = tile.emoji, fontSize = 19.sp)
                            }
                            Spacer(modifier = Modifier.height(10.dp))
                            Text(
                                text = tile.title,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color(0xFF34222E)
                            )
                            Text(
                                text = tile.subtitle,
                                fontSize = 11.sp,
                                color = Color(0xFF7C6372),
                                lineHeight = 14.sp
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(7.dp)
                        .clip(CircleShape)
                        .background(Color(0xFFE56B8A))
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = "Tip: Add the Closer Love Note widget to your home screen",
                    fontSize = 11.sp,
                    color = Color(0xFF8C6D7E)
                )
            }
        }
    }
}
