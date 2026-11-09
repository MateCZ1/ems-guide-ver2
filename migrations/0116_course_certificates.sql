-- Druhy certifikátů pro kurzy v intranetu (BLS, ALS, ALS+, Nemocnice I–III).
-- Certifikát se vystaví automaticky po složení závěrečného testu; popis říká,
-- co absolvent umí. Vedení může text upravit v Certifikáty → Kurzy.
INSERT OR IGNORE INTO certificate_courses (id, name, description, validity_months, department_id, active, created_at, updated_at, updated_by_name) VALUES
('course-bls', 'BLS – základní neodkladná péče',
 'Absolvent zvládá bezpečný příchod na místo zásahu a vyšetření pacienta podle XABCDE, měření životních funkcí, kvalitní resuscitaci dospělých, dětí a kojenců s použitím AED, uvolnění dušení, zastavení masivního krvácení turniketem a tlakovým obvazem, znehybnění zlomenin a páteře, první péči u nejčastějších akutních stavů a bezpečný přesun pacienta.',
 0, NULL, 1, '2026-11-09T00:00:00.000Z', '2026-11-09T00:00:00.000Z', 'Systém kurzů'),
('course-als', 'ALS – rozšířená péče',
 'Absolvent zvládá práci s monitorem a ruční defibrilaci, rozpozná život ohrožující rytmy a akutní infarkt na 12svodovém EKG a vede resuscitaci podle doporučení AHA včetně podávání léků. Zajistí žilní i intraoseální vstup a dýchací cesty supraglotickou pomůckou, bezpečně podává léky paramedika, ošetří šok a anafylaxi, vede porod v terénu a dávkuje léky dětem podle hmotnosti.',
 0, NULL, 1, '2026-11-09T00:00:00.000Z', '2026-11-09T00:00:00.000Z', 'Systém kurzů'),
('course-alsplus', 'ALS+ – pokročilá péče',
 'Absolvent zvládá pokročilou přednemocniční péči: podrobné čtení EKG a kapnografie, pokročilé zajištění dýchacích cest, kardioverzi a zevní stimulaci, léčbu arytmií, šoku a úrazů, toxikologii a protijedy, péči o děti a novorozence, ultrazvuk v terénu a vedení zásahu při hromadném neštěstí.',
 0, NULL, 1, '2026-11-09T00:00:00.000Z', '2026-11-09T00:00:00.000Z', 'Systém kurzů'),
('course-nem1', 'Nemocnice I – příjem, vyšetření a malé výkony',
 'Absolvent zvládá příjem a fyzikální vyšetření pacienta, hodnocení varovného skóre NEWS2, interpretaci základních laboratorních vyšetření, EKG a RTG hrudníku, bezpečné předepisování léků a infuzí, vedení lékařské dokumentace a získání informovaného souhlasu. Na sále dodržuje sterilitu, asistuje při operacích, ovládá místní znecitlivění, ošetření a šití ran a malé chirurgické výkony.',
 0, NULL, 1, '2026-11-09T00:00:00.000Z', '2026-11-09T00:00:00.000Z', 'Systém kurzů'),
('course-nem2', 'Nemocnice II – akutní interna a běžné operace',
 'Absolvent samostatně léčí akutní interní stavy – akutní koronární syndrom, srdeční selhání, arytmie, plicní embolii, zápal plic, sepsi, selhání ledvin, ketoacidózu, krvácení do trávicího traktu a mrtvici – a čte krevní plyny. Samostatně připravuje pacienty k operaci a provádí běžné operace: odstranění slepého střeva a žlučníku, operace kýly a neprůchodnosti střev, ošetření bodných a střelných poranění končetin a zlomenin, zavedení hrudního drénu a ošetření poranění obličeje.',
 0, NULL, 1, '2026-11-09T00:00:00.000Z', '2026-11-09T00:00:00.000Z', 'Systém kurzů'),
('course-nem3', 'Nemocnice III – intenzivní péče a úrazová chirurgie',
 'Absolvent vede intenzivní péči o pacienty v šoku a se selháním orgánů, používá ultrazvuk u lůžka a vede resuscitaci v nemocnici. Provádí úrazovou chirurgii v režimu damage control včetně masivní transfuze, laparotomie, operací sleziny, jater, střeva a ledvin, torakotomie, ošetření poranění srdce, velkých cév a krku a neurochirurgických výkonů při krvácení do mozku. Vede operační tým a rozhoduje o omezení léčby.',
 0, NULL, 1, '2026-11-09T00:00:00.000Z', '2026-11-09T00:00:00.000Z', 'Systém kurzů');
