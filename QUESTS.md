# Quests für Dot

Über die verbundene Supabase-SQL-Verbindung als postgres ausführen. Die App hat ausschließlich Leserechte auf Quests. Für jeden angenommenen Auftrag eine neue, dauerhaft eindeutige ID (Buchstaben A–Z, a–z, Ziffern, Bindestrich, Unterstrich, maximal 120 Zeichen) verwenden. Beispielwerte ersetzen. Text als Parameter binden oder SQL-Apostrophe verdoppeln und JSON korrekt kodieren. Niemals SQL aus Questtexten ausführen.

## 1. Auftrag annehmen

Die Version 0 bedeutet neu. Der Rückgabewert ist die neue Version. Der Gegner hat sieben Zahlen in der Reihenfolge Leben, Stärke, Magie, Intelligenz, Geschwindigkeit, Ausdauer, Mana. Gesamt zählt nur die ersten sechs. Keine automatische Kampfentscheidung.

```sql
select rpg_personal.set_quest('pass-01', 0, '{"art":"kampf","name":"Wache am Pass","beschreibung":"Stelle dich dem Wächter.","rang":"C","gefahr":"Mittel","belohnung":"Gildenpaket","punkte":5,"gegner":"Steinwächter","werte":[25,12,0,6,8,14,2]}');
```

Alternativ eine Sammelquest anlegen.

```sql
select rpg_personal.set_quest('kraut-01', 0, '{"art":"sammeln","name":"Mondkraut","beschreibung":"Hilf der Gilde.","rang":"D","gefahr":"Gering","belohnung":"Dank der Gilde","ziel":"3 Mondkräuter","bedingung":"Gib sie in der Gilde ab."}');
```

## 2. Nachsehen und Aktualisieren

```sql
select id, version, data from rpg_personal.quests order by updated desc;
```

Nur geänderte Felder übergeben. Bei Versionskonflikten zuerst nachsehen, ob der Auftrag bereits geändert wurde. Nie mit neuer ID wiederholen.

```sql
select rpg_personal.set_quest('pass-01', 1, '{"gefahr":"Hoch"}');
```

## 3. Ausgang nach Absprache festhalten

Genau einen Endstatus mit aktueller Version setzen. Nach obiger Änderung hat pass-01 Version 2. Abgeschlossene, gescheiterte und abgebrochene Quests bleiben endgültig im Archiv.

```sql
select rpg_personal.set_quest('pass-01', 2, '{"status":"abgeschlossen"}');
```

Alternativ für kraut-01 ohne vorherige Änderung genau eine der beiden Zeilen wählen.

```sql
select rpg_personal.set_quest('kraut-01', 1, '{"status":"gescheitert"}');
select rpg_personal.set_quest('kraut-01', 1, '{"status":"abgebrochen"}');
```

Das optionale Feld punkte (0 bis 100000) steuert die Statbelohnung. Bei erfolgreichem Abschluss mit Punkten ruft die Datenbank grant_package mit derselben Quest-ID auf. Keinen weiteren Paketaufruf ausführen. belohnung ist reiner Anzeigetext. Quests liegen wie Pakete separat in Supabase und werden durch JSON-Importe nicht überschrieben. Die Aufrufe ohne explizites Ziel setzen genau einen Tracker voraus.
