package com.edunest.fakesocial

import android.app.Activity
import android.os.Bundle
import android.widget.TextView

class FakeActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(TextView(this).apply { text = "Endless feed"; textSize = 32f; setPadding(48, 200, 48, 48) })
    }
}
