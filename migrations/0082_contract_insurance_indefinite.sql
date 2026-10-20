-- Pojistné u smluv na dobu neurčitou: místo „za celou dobu trvání smlouvy“
-- (počítáno jako jeden měsíc) se uvádí platba za každý další měsíc.
UPDATE contract_templates
SET body = REPLACE(body,
  'tj. **{{= pocet * cena | $}} měsíčně** a **{{= pocet * cena * mesice | $}} za celou dobu trvání smlouvy**.',
  'tj. **{{= pocet * cena | $}} měsíčně**{{#urcita}} a **{{= pocet * cena * mesice | $}} za celou dobu trvání smlouvy**{{/urcita}}{{#neurcita}}, a dále **{{= pocet * cena | $}} za každý další měsíc** po celou dobu trvání smlouvy{{/neurcita}}.')
WHERE id IN ('tpl-pojisteni', 'tpl-sluzba');

-- Článek IV u tpl-pojisteni: u doby neurčité nepsat „na dobu určitou“ ani
-- „uplynutím sjednané doby zaniká“.
UPDATE contract_templates
SET body = REPLACE(REPLACE(body,
  '1. Smlouva se uzavírá na dobu určitou od {{od}} do {{do}}.',
  '1. Smlouva se uzavírá {{#urcita}}na dobu určitou od {{od}} do {{do}}{{/urcita}}{{#neurcita}}na dobu neurčitou s účinností od {{od}}{{/neurcita}}.'),
  '2. V souladu s §11 písm. B) bod 3 zákona o zdravotní péči pojištění uplynutím sjednané doby zaniká, pokud se strany písemně nedohodnou na jeho prodloužení.',
  '2. {{#urcita}}V souladu s §11 písm. B) bod 3 zákona o zdravotní péči pojištění uplynutím sjednané doby zaniká, pokud se strany písemně nedohodnou na jeho prodloužení.{{/urcita}}{{#neurcita}}Pojištění trvá, dokud smlouvu některá ze stran nevypoví podle odstavce 3.{{/neurcita}}')
WHERE id = 'tpl-pojisteni';
