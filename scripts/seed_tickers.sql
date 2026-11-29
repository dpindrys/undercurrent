-- Seed tickers for project zarkeypkrnouedhcjswb
-- Run in Supabase Dashboard → SQL Editor
begin;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('ELF', 'e.l.f. Beauty', 'Beauty & Skincare', ARRAY['halo glow', 'lip oil', 'ulta restock', 'dupe', 'tiktok beauty']::text[], ARRAY['MakeupAddiction', 'Sephora', 'beauty', 'MUAontheCheap']::text[], 'Viral mass-beauty SKUs drive a large share of growth and retail sell-through.', 86)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('CELH', 'Celsius Holdings', 'Restaurants & Beverage', ARRAY['celsius', 'energy drink', 'gym cooler', 'flavor drop', 'pepsi distribution']::text[], ARRAY['celsius', 'EnergyDrinks', 'fitness', 'Supplements']::text[], 'Brand heat and distribution gains translate directly into category volume.', 85)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('ONON', 'On Holding', 'Apparel & Footwear', ARRAY['cloudmonster', 'cloudsurfer', 'on cloud', 'running shoe', 'restock']::text[], ARRAY['Running', 'AdvancedRunning', 'BuyItForLife', 'sneakers']::text[], 'Hero running franchises concentrate growth and scarcity narratives.', 84)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('DECK', 'Deckers Outdoor', 'Apparel & Footwear', ARRAY['hoka', 'bondi', 'clifton', 'ugg', 'sold out']::text[], ARRAY['Running', 'Hoka', 'frugalmalefashion', 'sneakers']::text[], 'Hoka/UGG sell-outs are high-visibility proxies for brand demand.', 88)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('BIRK', 'Birkenstock Holding', 'Apparel & Footwear', ARRAY['birkenstock', 'arizona', 'boston clog', 'comfort shoe']::text[], ARRAY['BuyItForLife', 'femalefashionadvice', 'malefashionadvice']::text[], 'Core silhouette demand and pricing power show up in restock chatter.', 74)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('CROX', 'Crocs', 'Apparel & Footwear', ARRAY['crocs', 'jibbitz', 'echo clog', 'heyzdude', 'collab drop']::text[], ARRAY['crocs', 'sneakers', 'streetwear']::text[], 'Collab and clog demand remain concentrated brand drivers.', 72)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('LULU', 'Lululemon Athletica', 'Apparel & Footwear', ARRAY['align', 'define jacket', 'scuba hoodie', 'restock', 'lululemon']::text[], ARRAY['lululemon', 'xxfitness', 'frugalmalefashion']::text[], 'Hero apparel SKUs and membership culture drive recurring demand signals.', 80)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('ANF', 'Abercrombie & Fitch', 'Apparel & Footwear', ARRAY['abercrombie', 'curve love', 'hollister', 'tiktok haul']::text[], ARRAY['femalefashionadvice', 'malefashionadvice', 'FrugalFemaleFashion']::text[], 'Social hauls and fit chatter track brand reacceleration.', 78)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('GAP', 'Gap', 'Apparel & Footwear', ARRAY['gap', 'old navy', 'banana republic', 'denim', 'athleisure']::text[], ARRAY['frugalmalefashion', 'FrugalFemaleFashion', 'femalefashionadvice']::text[], 'Multi-banner traffic and denim/athleisure chatter proxy turnaround.', 68)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('URBN', 'Urban Outfitters', 'Apparel & Footwear', ARRAY['urban outfitters', 'anthropologie', 'free people', 'fp movement']::text[], ARRAY['femalefashionadvice', 'FrugalFemaleFashion', 'weddingplanning']::text[], 'Anthropologie/FP demand is a visible share of consolidated growth.', 70)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('ULTA', 'Ulta Beauty', 'Beauty & Skincare', ARRAY['ulta', 'beauty haul', 'points multiplier', 'restock', 'shop-in']::text[], ARRAY['Ulta', 'MakeupAddiction', 'beauty']::text[], 'Traffic and exclusives chatter lead retail beauty comps.', 76)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('ODD', 'Oddity Tech', 'Beauty & Skincare', ARRAY['spoiledchild', 'facetool', 'oddity', 'ai beauty', 'quiz']::text[], ARRAY['SkincareAddiction', '30PlusSkinCare', 'beauty']::text[], 'DTC quiz conversion and viral SKUs concentrate revenue quality.', 79)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('SHAK', 'Shake Shack', 'Restaurants & Beverage', ARRAY['shake shack', 'shackburger', 'line', 'app order', 'concrete']::text[], ARRAY['fastfood', 'nyc', 'Doordash']::text[], 'Unit traffic and LTO social spikes map to same-store demand.', 71)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('CAVA', 'Cava Group', 'Restaurants & Beverage', ARRAY['cava', 'harissa', 'spicy lamb', 'mediterranean', 'long line']::text[], ARRAY['fastfood', 'vegancirclejerk', 'MealPrepSunday']::text[], 'Line/traffic virality is a leading unit-demand proxy.', 81)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('CMG', 'Chipotle Mexican Grill', 'Restaurants & Beverage', ARRAY['chipotle', 'burrito bowl', 'menu hack', 'digital order', 'lto']::text[], ARRAY['chipotle', 'fastfood', 'Doordash']::text[], 'Digital mix and LTO chatter remain mature but still demand-visible.', 74)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('WING', 'Wingstop', 'Restaurants & Beverage', ARRAY['wingstop', 'flavor of the month', 'garlic parmesan', 'delivery']::text[], ARRAY['fastfood', 'Doordash', 'wingstop']::text[], 'Flavor LTOs drive measurable order spikes and delivery rank chatter.', 77)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('BROS', 'Dutch Bros', 'Restaurants & Beverage', ARRAY['dutch bros', 'rebel', 'broista', 'drive thru', 'secret menu']::text[], ARRAY['dutchbros', 'Coffee', 'fastfood']::text[], 'Drive-thru culture and Rebel drinks concentrate unit economics narrative.', 73)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('SG', 'Sweetgreen', 'Restaurants & Beverage', ARRAY['sweetgreen', 'salad', 'infinite kitchen', 'harvest bowl', 'line']::text[], ARRAY['nyc', 'loseit', 'MealPrepSunday']::text[], 'Automation and lunch traffic chatter track brand demand quality.', 69)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('OTLY', 'Oatly Group', 'Restaurants & Beverage', ARRAY['oatly', 'oat milk', 'barista edition', 'cafe', 'plant milk']::text[], ARRAY['Coffee', 'vegan', 'PlantBasedDiet']::text[], 'Barista channel adoption shows up in cafe and retail mention mix.', 62)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('VITL', 'Vital Farms', 'Restaurants & Beverage', ARRAY['vital farms', 'pasture raised eggs', 'butter', 'costco eggs']::text[], ARRAY['Costco', 'Homesteading', 'EatCheapAndHealthy']::text[], 'Premium egg/butter shelf presence and restock talk signal category share.', 67)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('FRPT', 'Freshpet', 'Home & Retail', ARRAY['freshpet', 'fresh dog food', 'fridge', 'pet food', 'sold out']::text[], ARRAY['dogs', 'puppy101', 'Petfood']::text[], 'Fridge outages and restock hunts are high-conviction demand receipts.', 75)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('YETI', 'YETI Holdings', 'Home & Retail', ARRAY['yeti', 'rambler', 'cooler', 'tumbler', 'custom']::text[], ARRAY['CampingandHiking', 'golf', 'BuyItForLife']::text[], 'Drinkware/cooler culture drives brand premium and repeat purchase.', 70)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('SHOO', 'Steven Madden', 'Apparel & Footwear', ARRAY['steve madden', 'boots', 'heels', 'tiktok shoes']::text[], ARRAY['femalefashionadvice', 'RepLadies', 'FrugalFemaleFashion']::text[], 'Trend footwear cycles show up quickly in social haul chatter.', 66)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('DUOL', 'Duolingo', 'Gaming & Media', ARRAY['duolingo', 'streak', 'duo owl', 'super duolingo', 'language']::text[], ARRAY['duolingo', 'languagelearning', 'memes']::text[], 'Streak culture and Super conversion are core engagement monetization levers.', 73)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('RBLX', 'Roblox', 'Gaming & Media', ARRAY['roblox', 'ugc', 'robux', 'experience', 'creator']::text[], ARRAY['roblox', 'RobloxHelp', 'gaming']::text[], 'UGC virality and Robux spend map to platform engagement quality.', 79)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('TTWO', 'Take-Two Interactive', 'Gaming & Media', ARRAY['gta', 'gta online', 'rockstar', 'wishlist', 'take two']::text[], ARRAY['GTAV', 'GTA6', 'pcgaming']::text[], 'GTA franchise hype cycles dominate near-term demand narratives.', 82)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('EA', 'Electronic Arts', 'Gaming & Media', ARRAY['ea sports', 'fc', 'madden', 'apex', 'ultimate team']::text[], ARRAY['EASportsFC', 'Madden', 'apexlegends']::text[], 'Live-service and Ultimate Team engagement concentrate recurring spend.', 76)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('LOGI', 'Logitech', 'Consumer Tech', ARRAY['logitech', 'mx master', 'g pro', 'webcam', 'keyboard']::text[], ARRAY['MouseReview', 'MechanicalKeyboards', 'battlestations']::text[], 'Peripheral upgrade cycles are visible in creator/setup content.', 68)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('SONO', 'Sonos', 'Consumer Tech', ARRAY['sonos', 'era', 'arc', 'soundbar', 'multi room']::text[], ARRAY['sonos', 'hometheater', 'audiophile']::text[], 'Home audio setup threads proxy replacement and attach demand.', 70)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('GPRO', 'GoPro', 'Consumer Tech', ARRAY['gopro', 'hero', 'action camera', 'vlog', 'snow']::text[], ARRAY['gopro', 'ActionCameras', 'skiing']::text[], 'Seasonal action capture demand shows in creator and outdoor chatter.', 58)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('CRSR', 'Corsair Gaming', 'Consumer Tech', ARRAY['corsair', 'icue', 'gaming pc', 'headset', 'aio']::text[], ARRAY['Corsair', 'buildapc', 'pcmasterrace']::text[], 'PC component and peripheral cycles track enthusiast spend.', 64)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('GRMN', 'Garmin', 'Consumer Tech', ARRAY['garmin', 'forerunner', 'fenix', 'watch face', 'training load']::text[], ARRAY['Garmin', 'running', 'triathlon']::text[], 'Wearable training culture drives upgrade and attach demand.', 77)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('PTON', 'Peloton Interactive', 'Consumer Tech', ARRAY['peloton', 'bike+', 'tread', 'instructor', 'challenge']::text[], ARRAY['pelotoncycle', 'xxfitness', 'homegym']::text[], 'Class engagement and hardware scarcity anecdotes track demand recovery.', 68)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('PLNT', 'Planet Fitness', 'Consumer Tech', ARRAY['planet fitness', 'black card', 'gym', 'new year', 'pf']::text[], ARRAY['planetfitness', 'loseit', 'Fitness']::text[], 'Membership promo and traffic chatter proxy join/cancel dynamics.', 65)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('WRBY', 'Warby Parker', 'Consumer Tech', ARRAY['warby parker', 'glasses', 'home try on', 'frames', 'contacts']::text[], ARRAY['WarbyParker', 'frugal', 'malefashionadvice']::text[], 'Try-on and frame drops concentrate DTC eyewear demand signals.', 69)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('BBWI', 'Bath & Body Works', 'Home & Retail', ARRAY['bath and body works', 'candle day', 'body care', 'semi annual sale']::text[], ARRAY['BathandBodyWorks', 'fragrance', 'Coupons']::text[], 'Candle Day and SAS chatter are high-frequency demand receipts.', 72)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('FIVE', 'Five Below', 'Home & Retail', ARRAY['five below', 'new arrivals', 'teen', 'impulse buy', 'restock']::text[], ARRAY['FiveBelow', 'Frugal', 'teenagers']::text[], 'Treasure-hunt and teen viral finds proxy traffic intensity.', 71)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('ASO', 'Academy Sports', 'Home & Retail', ARRAY['academy sports', 'yeti cooler', 'hunting', 'cleats', 'outdoor']::text[], ARRAY['Hunting', 'sports', 'Frugal']::text[], 'Seasonal outdoor/sports gear chatter tracks retail demand.', 66)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('DKS', 'Dick''s Sporting Goods', 'Home & Retail', ARRAY['dicks sporting goods', 'house of sport', 'cleats', 'golf', 'running']::text[], ARRAY['running', 'golf', 'soccer']::text[], 'House of Sport traffic and category hauls show retail engagement.', 70)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('WSM', 'Williams-Sonoma', 'Home & Retail', ARRAY['pottery barn', 'west elm', 'williams sonoma', 'registry', 'furniture']::text[], ARRAY['InteriorDesign', 'HomeDecorating', 'weddingplanning']::text[], 'Brand-site makeover content and registry alerts proxy home demand.', 76)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('RH', 'RH', 'Home & Retail', ARRAY['rh', 'restoration hardware', 'gallery', 'membership', 'backorder']::text[], ARRAY['InteriorDesign', 'luxury', 'HomeDecorating']::text[], 'Lead-time/backorder language signals high-intent luxury demand.', 72)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('W', 'Wayfair', 'Home & Retail', ARRAY['wayfair', 'furniture', 'way day', 'apartment', 'decor']::text[], ARRAY['ApartmentDesign', 'femalelivingspace', 'malelivingspace']::text[], 'Promo events and furniture hauls track online home spend.', 67)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('CHWY', 'Chewy', 'Home & Retail', ARRAY['chewy', 'autoship', 'dog food', 'pet pharmacy', 'treats']::text[], ARRAY['dogs', 'cats', 'Petfood']::text[], 'Autoship and pharmacy chatter concentrate recurring pet spend.', 74)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('MAT', 'Mattel', 'Gaming & Media', ARRAY['barbie', 'hot wheels', 'mattel', 'collector', 'drop']::text[], ARRAY['barbie', 'HotWheels', 'toys']::text[], 'Collector drops and franchise heat drive toy demand cycles.', 71)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('HAS', 'Hasbro', 'Gaming & Media', ARRAY['hasbro', 'transformers', 'magic the gathering', 'nerf', 'monopoly']::text[], ARRAY['magicTCG', 'transformers', 'boardgames']::text[], 'TCG and franchise drops concentrate high-engagement spend.', 73)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('FNKO', 'Funko', 'Gaming & Media', ARRAY['funko', 'pop', 'exclusive', 'convention', 'chase']::text[], ARRAY['funkopop', 'collectables', 'disney']::text[], 'Exclusive/chase drops create bursty collector demand signals.', 60)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('BBY', 'Best Buy', 'Consumer Tech', ARRAY['best buy', 'open box', 'geek squad', 'oled', 'preorder']::text[], ARRAY['bapcsalescanada', 'buildapcsales', 'television']::text[], 'Preorder and open-box chatter proxy consumer electronics traffic.', 69)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('SPOT', 'Spotify', 'Gaming & Media', ARRAY['spotify', 'wrapped', 'playlist', 'podcast', 'premium']::text[], ARRAY['spotify', 'podcasts', 'Music']::text[], 'Wrapped and Premium conversion moments concentrate engagement monetization.', 78)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('NFLX', 'Netflix', 'Gaming & Media', ARRAY['netflix', 'binge', 'password sharing', 'hit series', 'ad tier']::text[], ARRAY['netflix', 'television', 'movies']::text[], 'Hit-title virality and plan mix chatter track subscriber demand.', 80)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('RDDT', 'Reddit', 'Gaming & Media', ARRAY['reddit', 'subreddit', 'karma', 'ipo', 'front page']::text[], ARRAY['reddit', 'TheoryOfReddit', 'technology']::text[], 'Platform engagement is itself the demand surface for social arbitrage.', 75)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('ASTS', 'AST SpaceMobile', 'Space', ARRAY['asts', 'spacemobile', 'satellite', 'direct to cell', 'spectrum']::text[], ARRAY['ASTSpaceMobile', 'space', 'stocks']::text[], 'Satellite demo milestones drive retail conviction ahead of Street parity.', 70)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('RKLB', 'Rocket Lab', 'Space', ARRAY['rocket lab', 'electron', 'neutron', 'launch', 'space']::text[], ARRAY['RocketLab', 'space', 'SpaceXLounge']::text[], 'Launch cadence and Neutron updates concentrate space retail attention.', 72)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('NBIS', 'Nebius Group', 'AI', ARRAY['nebius', 'ai cloud', 'gpu', 'data center', 'inference']::text[], ARRAY['MachineLearning', 'LocalLLaMA', 'stocks']::text[], 'AI infra capacity chatter is a leading retail narrative for GPU cloud.', 74)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

insert into public.tickers as t (ticker, company, category, keywords, subreddits, materiality, materiality_score)
values ('HIMS', 'Hims & Hers Health', 'Consumer Tech', ARRAY['hims', 'hers', 'weight loss', 'glp-1', 'telehealth', 'hair loss']::text[], ARRAY['Hims', 'PapillonReelTalk', 'trt']::text[], 'GLP-1 and telehealth acquisition chatter concentrate growth narratives.', 81)
on conflict (ticker) do update set
  company = excluded.company,
  category = excluded.category,
  keywords = excluded.keywords,
  subreddits = excluded.subreddits,
  materiality = excluded.materiality,
  materiality_score = excluded.materiality_score;

commit;
