package br.ryan.trilhadourada;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Quando o celular liga de novo, marca o próximo lembrete. */
public class AoLigar extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) { Lembrete.agenda(c); }
}
