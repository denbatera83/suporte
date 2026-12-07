package br.ryan.trilhadourada;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.BitmapFactory;
import android.os.Build;
import java.util.Calendar;
import java.util.Random;

/** Lembrete diário: "Bora jogar? Vamos pegar moedas!" (todo dia às 17:30, se o jogador quiser). */
public class Lembrete extends BroadcastReceiver {
    static final String CANAL = "lembretes";
    static final int HORA = 17, MINUTO = 30;
    static final String[][] FRASES = {
        { "🪙 Bora jogar?", "As moedas estão brilhando na Trilha Dourada. Vamos pegar todas!" },
        { "🌅 Hora de correr!", "O pôr do sol chegou na trilha. Vem pegar moedas!" },
        { "🏃‍♀️ Vamos pegar moeda?", "Pula os troncos, escorrega nos galhos e enche o seu cofre!" },
        { "🧲 Cadê você?", "O ímã, o escudo e a estrela estão te esperando na trilha." },
        { "🌙 As estrelas apareceram!", "Já anoiteceu na Trilha Dourada. Bora correr até amanhecer?" },
    };

    @Override public void onReceive(Context c, Intent i) { if (ligado(c)) mostra(c, null, null); agenda(c); }

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("trilha", Context.MODE_PRIVATE); }
    static boolean ligado(Context c) { return prefs(c).getBoolean("lembretes", true); }

    /** Marca o próximo lembrete: hoje às 17:30 (se ainda faltar 3 horas ou mais), senão amanhã. */
    static void agenda(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(c, 7, new Intent(c, Lembrete.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (am == null) return;
        am.cancel(pi);
        if (!ligado(c)) return;
        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, HORA); cal.set(Calendar.MINUTE, MINUTO); cal.set(Calendar.SECOND, 0); cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() < System.currentTimeMillis() + 3L * 3600 * 1000) cal.add(Calendar.DAY_OF_YEAR, 1);
        if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
        else am.set(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
    }

    static void mostra(Context c, String titulo, String texto) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (titulo == null) {
            SharedPreferences p = prefs(c); int rec = p.getInt("recorde", 0), cofre = p.getInt("cofre", 0);
            Random r = new Random(); int n = r.nextInt(FRASES.length + 2);
            if (n == FRASES.length && rec > 0) { titulo = "🏆 Desafio do dia"; texto = "Seu recorde é " + rec + " pontos. Será que hoje você passa?"; }
            else if (n == FRASES.length + 1 && cofre > 0) { titulo = "💰 Seu cofre"; texto = "Você já juntou " + cofre + " moedas. Vamos encher mais?"; }
            else { String[] f = FRASES[r.nextInt(FRASES.length)]; titulo = f[0]; texto = f[1]; }
        }
        Notification.Builder b = new Notification.Builder(c);
        if (Build.VERSION.SDK_INT >= 26) {
            try { // canal de notificação (Android 8+), feito por reflexão porque o SDK de montagem é antigo
                Class<?> ch = Class.forName("android.app.NotificationChannel");
                Object canal = ch.getConstructor(String.class, CharSequence.class, int.class).newInstance(CANAL, "Lembretes para jogar", 3);
                ch.getMethod("setDescription", String.class).invoke(canal, "Um aviso por dia chamando para correr e pegar moedas");
                NotificationManager.class.getMethod("createNotificationChannel", ch).invoke(nm, canal);
                Notification.Builder.class.getMethod("setChannelId", String.class).invoke(b, CANAL);
            } catch (Exception e) { }
        }
        Intent abrir = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        b.setSmallIcon(R.drawable.ic_notif)
         .setLargeIcon(BitmapFactory.decodeResource(c.getResources(), R.mipmap.ic_launcher))
         .setContentTitle(titulo).setContentText(texto)
         .setStyle(new Notification.BigTextStyle().bigText(texto))
         .setColor(0xFFFFB020).setAutoCancel(true)
         .setContentIntent(PendingIntent.getActivity(c, 0, abrir, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        try { nm.notify(1, b.build()); } catch (Exception e) { }
    }
}
