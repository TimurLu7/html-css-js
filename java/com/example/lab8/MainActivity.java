package com.example.lab8;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;

public class MainActivity extends AppCompatActivity {

    private EditText etA, etX, etC;
    private RadioGroup rgMode;
    private RadioButton rbPositive, rbAny;
    private Button btnCalculate, btnSecondActivity;
    private TextView tvResult;

    private String lastResultText = "Вычисление ещё не выполнялось";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        // Находим элементы интерфейса по ID
        etA = findViewById(R.id.etA);
        etX = findViewById(R.id.etX);
        etC = findViewById(R.id.etC);
        rgMode = findViewById(R.id.rgMode);
        rbPositive = findViewById(R.id.rbPositive);
        rbAny = findViewById(R.id.rbAny);
        btnCalculate = findViewById(R.id.btnCalculate);
        btnSecondActivity = findViewById(R.id.btnSecondActivity);
        tvResult = findViewById(R.id.tvResult);

        // Обработка переключения RadioButton
        rgMode.setOnCheckedChangeListener(new RadioGroup.OnCheckedChangeListener() {
            @Override
            public void onCheckedChanged(RadioGroup group, int checkedId) {
                tvResult.setText("Режим изменён. Нажмите «Вычислить».");
            }
        });

        // Обработка нажатия на кнопку "Вычислить"
        btnCalculate.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                calculateFunction();
            }
        });

        // Обработка нажатия на кнопку перехода на вторую Activity
        btnSecondActivity.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                Intent intent = new Intent(MainActivity.this, SecondActivity.class);
                intent.putExtra("result_info", lastResultText);
                startActivity(intent);
            }
        });
    }

    private void calculateFunction() {
        String strA = etA.getText().toString().trim();
        String strX = etX.getText().toString().trim();
        String strC = etC.getText().toString().trim();

        // Проверка на пустые поля
        if (strA.isEmpty() || strX.isEmpty() || strC.isEmpty()) {
            tvResult.setText("Ошибка: заполните все поля (a, x, c).");
            return;
        }

        double a, x, c;
        try {
            a = Double.parseDouble(strA);
            x = Double.parseDouble(strX);
            c = Double.parseDouble(strC);
        } catch (NumberFormatException e) {
            tvResult.setText("Ошибка: введите корректные числа.");
            return;
        }

        // Проверка требования: недопустимость ввода 0 или отрицательных чисел
        if (rbPositive.isChecked() && (a <= 0 || x <= 0 || c <= 0)) {
            tvResult.setText("Недопустимый ввод: 0 и отрицательные числа запрещены!");
            return;
        }

        // Вычисление функции y = a * x^3 + c
        double y = a * Math.pow(x, 3) + c;

        lastResultText = String.format(
                "a = %.2f, x = %.2f, c = %.2f\ny = a * x³ + c = %.4f",
                a, x, c, y
        );
        tvResult.setText("Результат: y = " + String.format("%.4f", y));
    }
}
