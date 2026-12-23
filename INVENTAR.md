# Gildenbelohnungen

Nach bestätigtem Questabschluss ruft Dot über die autorisierte Supabase-SQL-Verbindung als `postgres` einmal auf

```sql
select rpg_personal.grant_package('gilde-001', 'Training der Gilde', 5);
```

- Die Quest-ID bezeichnet einen konkreten Abschluss. Bei Wiederholungsquests für jeden neuen Abschluss eine eigene ID verwenden, z. B. mit Datum. Für Wiederholungsversuche dieselbe ID beibehalten, auch nach einem Timeout.
- ID und Anzeigename jeweils 1 bis 120 Zeichen. Nur ganze Punkte von 1 bis 100000. Freitext als SQL-Parameter binden oder einfache Anführungszeichen verdoppeln.
- `true` bedeutet gutgeschrieben, `false` bereits vergeben. Auch leere Pakete bleiben zur Duplikatprüfung gespeichert.
- Die Funktion prüft keine Questbedingungen. Dot prüft den Abschluss vor dem Aufruf. Keine Tabellen direkt bearbeiten. Keine Schlüssel oder privaten Links erforderlich.
- Der Aufruf setzt genau einen Tracker voraus und bricht bei mehreren ab. Das optionale vierte Argument ist für gezielte administrative Tests vorgesehen.
- Die Rolle postgres besitzt umfassende Projektrechte. Diese Verbindung nur vertrauenswürdigen Administratoren überlassen. Die Funktion begrenzt keine sonstigen Rechte dieser Rolle.

## Speicherung

`inventory.sql` ist die bereits angewandte Migration. Der private Tracker lädt über `rpg_inventory` Spielstand und Pakete zusammen. Derselbe Versionszähler schützt Schreiben und Einlösen. Bei einem Konflikt zuerst den neuen Stand prüfen. Die sechs Einträge in spent entsprechen Leben, Stärke, Magie, Intelligenz, Geschwindigkeit und Ausdauer. Jede Einlösung verbraucht eine ganze Anzahl verfügbarer Punkte für ein Attribut.

Der normale JSON-Export umfasst den Spielstand. Die Pakete und verbrauchten Punkte verbleiben separat in Supabase und werden durch einen JSON-Import weder ersetzt noch wiederhergestellt.
