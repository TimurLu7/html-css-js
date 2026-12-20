package com.example.lab8;

import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;

public class SecondActivity extends AppCompatActivity {

    private TextView tvInfo;
    private Button btnBack;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_second);

        tvInfo = findViewById(R.id.tvInfo);
        btnBack = findViewById(R.id.btnBack);

        // Получаем текст результата, переданный с первой страницы
        String resultInfo = getIntent().getStringExtra("result_info");
        if (resultInfo != null && !resultInfo.isEmpty()) {
            tvInfo.setText(resultInfo);
        } else {
            tvInfo.setText("Нет данных о вычислении.");
        }

        // Возврат на первую Activity
        btnBack.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                finish();
            }
        });
    }
}
