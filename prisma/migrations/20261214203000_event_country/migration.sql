-- Every event now says which Caribbean country it happens in (ISO 3166-1 alpha-2 code).

-- 1. Add the column, empty for now
ALTER TABLE "Event" ADD COLUMN "country" TEXT;

-- 2. Backfill: guess from the city where it names a well-known Caribbean place
UPDATE "Event" SET "country" = CASE
  WHEN "city" ~* '(port of spain|san fernando|arima|chaguanas|scarborough|tobago|trinidad|couva|point fortin|sangre grande|tunapuna|diego martin|maraval)' THEN 'TT'
  WHEN "city" ~* '(kingston|montego bay|ocho rios|negril|mandeville|spanish town|port antonio|jamaica)' THEN 'JM'
  WHEN "city" ~* '(bridgetown|holetown|speightstown|oistins|barbados)' THEN 'BB'
  WHEN "city" ~* '(nassau|freeport|bahamas|exuma|eleuthera|abaco)' THEN 'BS'
  WHEN "city" ~* '(georgetown|linden|new amsterdam|guyana)' THEN 'GY'
  WHEN "city" ~* '(paramaribo|suriname)' THEN 'SR'
  WHEN "city" ~* '(castries|rodney bay|soufri[eè]re|gros islet|saint lucia|st\.? lucia)' THEN 'LC'
  WHEN "city" ~* '(st\.? george''?s|grenada|carriacou)' THEN 'GD'
  WHEN "city" ~* '(kingstown|bequia|st\.? vincent)' THEN 'VC'
  WHEN "city" ~* '(roseau|portsmouth|dominica)' AND "city" !~* 'dominican' THEN 'DM'
  WHEN "city" ~* '(st\.? john''?s|antigua|barbuda)' THEN 'AG'
  WHEN "city" ~* '(basseterre|nevis|charlestown|st\.? kitts)' THEN 'KN'
  WHEN "city" ~* '(santo domingo|punta cana|puerto plata|dominican)' THEN 'DO'
  WHEN "city" ~* '(port-au-prince|cap-ha[iï]tien|haiti)' THEN 'HT'
  WHEN "city" ~* '(havana|habana|santiago de cuba|varadero|cuba)' THEN 'CU'
  WHEN "city" ~* '(san juan|ponce|mayag[uü]ez|puerto rico)' THEN 'PR'
  WHEN "city" ~* '(belize|belmopan|san pedro)' THEN 'BZ'
  WHEN "city" ~* '(oranjestad|aruba)' THEN 'AW'
  WHEN "city" ~* '(willemstad|cura[cç]ao)' THEN 'CW'
  WHEN "city" ~* '(george town|cayman)' THEN 'KY'
  WHEN "city" ~* '(philipsburg|sint maarten)' THEN 'SX'
  WHEN "city" ~* '(marigot|saint-martin|st\.? martin)' THEN 'MF'
  WHEN "city" ~* '(fort-de-france|martinique)' THEN 'MQ'
  WHEN "city" ~* '(pointe-[aà]-pitre|guadeloupe)' THEN 'GP'
  WHEN "city" ~* '(road town|tortola|virgin gorda)' THEN 'VG'
  WHEN "city" ~* '(charlotte amalie|st\.? thomas|st\.? croix)' THEN 'VI'
  WHEN "city" ~* '(providenciales|grand turk|turks)' THEN 'TC'
  WHEN "city" ~* '(the valley|anguilla)' THEN 'AI'
  WHEN "city" ~* '(montserrat|brades)' THEN 'MS'
  WHEN "city" ~* '(kralendijk|bonaire|saba|statia|sint eustatius)' THEN 'BQ'
  WHEN "city" ~* '(gustavia|st\.? barth)' THEN 'BL'
  -- Anything else (older test events in US cities) moves to Trinidad and Tobago, the home base
  ELSE 'TT'
END;

-- 3. Now every row has one, so make it required
ALTER TABLE "Event" ALTER COLUMN "country" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Event_country_status_startsAt_idx" ON "Event"("country", "status", "startsAt");
