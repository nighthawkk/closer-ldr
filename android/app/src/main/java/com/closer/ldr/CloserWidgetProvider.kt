package com.closer.ldr

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

class CloserWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        val quotes = listOf(
            "Sending you a tiny heartbeat across the miles ✨",
            "Same moon, same stars, counting down to our next hug 🌙",
            "Tap to leave a sticky note or doodle live 💕",
            "Thinking of you right now — come play a quick round! 💗"
        )
        for (widgetId in appWidgetIds) {
            val views = RemoteViews(context.packageName, R.layout.widget_closer)
            val quote = quotes[(widgetId + (System.currentTimeMillis() / 3600000L).toInt()) % quotes.size]
            views.setTextViewText(R.id.widget_message, quote)

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingIntent = PendingIntent.getActivity(
                context,
                widgetId,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)
            appWidgetManager.updateAppWidget(widgetId, views)
        }
    }
}
