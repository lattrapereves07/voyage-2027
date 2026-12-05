// Vocabulaire étoffé (déc. 2026) : resto, prix, marchandage, santé, transports, bébé, hébergement, temps, nature.
// Une ligne = id | catégorie | emoji | français | cebuano | phon. | vietnamien | phon. | cantonais | jyutping | phon. | tagalog | phon. | note
// Champ vide = pas de traduction dans cette langue. Phonétiques « à la française », approximatives : à faire valider par des habitants.
(() => {
  window.CATEGORIES.push(
    { id: "bebe", nom: "Bébé & Isao", emoji: "🍼" },
    { id: "hebergement", nom: "Hébergement", emoji: "🛏️" },
    { id: "temps", nom: "Temps & jours", emoji: "🕐" }
  );
  const L = `
derien|politesse|😌|De rien|Walay sapayan|wa-laï sa-pa-yan|Không có gì|khom co yi|唔使客氣|m4 sai2 haak3 hei3|m saï hak héï|Walang anuman|wa-lang a-nou-man
daccord|politesse|👌|D'accord|Sige|si-gué|Được|deuok|好|hou2|hô|Sige|si-gué
pasdeprobleme|politesse|😎|Pas de problème|Walay problema|wa-laï pro-blé-ma|Không sao|khom saô|冇問題|mou5 man6 tai4|mô man taï|Walang problema|wa-lang pro-blé-ma
jesaispas|politesse|🤔|Je ne sais pas|Ambot|am-bot|Tôi không biết|toï khom biét|唔知|m4 zi1|m tsi|Hindi ko alam|hin-di ko a-lam|familier mais courant ; plus poli : « Wala ko kahibalo »
attendez|politesse|⏳|Un instant, s'il vous plaît|Kadiyot lang|ka-di-yot lang|Chờ một chút|tcheu mot tchout|等陣|dang2 zan6|dang tsan|Sandali lang|san-da-li lang
repetez|politesse|🔁|Vous pouvez répéter ?|Usba palihug?|ous-ba pa-li-houg ?|Nói lại được không?|noï laï deuok khom ?|再講一次？|zoi3 gong2 jat1 ci3|tsoï kong yat tsi ?|Pakiulit po?|pa-ki-ou-lit po ?
passer|politesse|🚶|Pardon, je peux passer ?|Excuse lang|ex-kious lang|Xin lỗi, cho qua|sin loï tcho koua|唔該借借|m4 goi1 ze3 ze3|m goï tsé tsé|Makikiraan po|ma-ki-ki-ra-an po
abientot|politesse|👋|À bientôt !|Kita-kits!|ki-ta kits !|Hẹn gặp lại!|hèn gap laï !|再見！|zoi3 gin3|tsoï guine !|Kita-kits!|ki-ta kits !
doutuviens|rencontre|🗺️|D'où venez-vous ?|Taga asa ka?|ta-ga a-sa ka ?|Bạn từ đâu đến?|ban teu daou dén ?|你係邊度人？|nei5 hai6 bin1 dou6 jan4|néï haï bin dou yan ?|Taga-saan ka?|ta-ga sa-an ka ?
enchante|rencontre|🤗|Enchanté !|Nalipay ko nga nakaila nimo|na-li-paï ko nga na-ka-i-la ni-mo|Rất vui được gặp bạn|reut vouï deuok gap ban|好高興認識你|hou2 gou1 hing3 jing6 sik1 nei5|hô kô hing ying sik néï|Ikinagagalak kitang makilala|i-ki-na-ga-ga-lak ki-tang ma-ki-la-la
voyagefamille|rencontre|🎒|On voyage en famille|Nagbiyahe mi isip pamilya|nag-bi-ya-hé mi i-sip pa-mil-ya|Chúng tôi đi du lịch cả gia đình|tchoung toï di you litch ka ya dinh|我哋一家人去旅行|ngo5 dei6 jat1 gaa1 jan4 heoi3 leoi5 hang4|ngo déï yat ka yan heuï leuï hang|Bumibiyahe kami bilang pamilya|bou-mi-bi-ya-hé ka-mi bi-lang pa-mil-ya
deuxmois|rencontre|📅|Pour deux mois|Duha ka bulan|dou-ha ka bou-lan|Hai tháng|haï thang|兩個月|loeng5 go3 jyut6|leung ko yut|Dalawang buwan|da-la-wang bou-wan
anglais|rencontre|🇬🇧|Vous parlez anglais ?|Kahibalo ka mo-English?|ka-hi-ba-lo ka mo ing-lich ?|Bạn nói tiếng Anh không?|ban noï tiéng anh khom ?|你識唔識講英文？|nei5 sik1 m4 sik1 gong2 jing1 man2|néï sik m sik kong ying man ?|Marunong ka bang mag-Ingles?|ma-rou-nong ka bang mag ing-lés ?
unpeu|rencontre|🤏|Un peu|Gamay ra|ga-maï ra|Một chút|mot tchout|少少|siu2 siu2|siou siou|Kaunti lang|ka-oun-ti lang
photo|rencontre|📸|Je peux prendre une photo ?|Pwede ko mag-picture?|pwé-dé ko mag pik-tiour ?|Chụp hình được không?|tchoup hinh deuok khom ?|可唔可以影相？|ho2 m4 ho2 ji5 jing2 soeng2|ho m ho yi ying seung ?|Puwede bang mag-picture?|pou-wé-dé bang mag pik-tiour ?
gentil|rencontre|💐|Vous êtes très gentil|Buotan kaayo ka|bou-o-tan ka-a-yo ka|Bạn tốt quá|ban tot koua|你人好好|nei5 jan4 hou2 hou2|néï yan hô hô|Ang bait mo|ang ba-it mo
adore|rencontre|😍|On adore ici !|Ganahan kaayo mi diri!|ga-na-han ka-a-yo mi di-ri !|Chúng tôi rất thích nơi này!|tchoung toï reut thitch neuï naï !|我哋好鍾意呢度！|ngo5 dei6 hou2 zung1 ji3 ni1 dou6|ngo déï hô tsoung yi ni dou !|Gustong-gusto namin dito!|gous-tong gous-to na-min di-to !
mafemme|rencontre|👩|C'est ma femme|Akong asawa|a-kong a-sa-wa|Đây là vợ tôi|déï la veu toï|佢係我老婆|keoi5 hai6 ngo5 lou5 po4|keuï haï ngo lô po|Asawa ko|a-sa-wa ko
monmari|rencontre|👨|C'est mon mari|Akong bana|a-kong ba-na|Đây là chồng tôi|déï la tchong toï|佢係我老公|keoi5 hai6 ngo5 lou5 gung1|keuï haï ngo lô koung|Asawa ko|a-sa-wa ko
vosenfants|rencontre|👧|Vous avez des enfants ?|Naa kay anak?|na-a kaï a-nak ?|Bạn có con không?|ban co con khom ?|你有冇仔女？|nei5 jau5 mou5 zai2 neoi5|néï yaou mô tsaï neuï ?|May anak ka?|maï a-nak ka ?
accueil|rencontre|🏡|Merci pour votre accueil|Salamat sa pag-abiabi|sa-la-mat sa pag a-bi-a-bi|Cảm ơn đã tiếp đón|kam eun da tiép done|多謝你哋招待|do1 ze6 nei5 dei6 ziu1 doi6|do tsé néï déï tsiou toï|Salamat sa pagtanggap|sa-la-mat sa pag-tang-gap
invitation|rencontre|💌|Merci pour l'invitation|Salamat sa pagdapit|sa-la-mat sa pag-da-pit|Cảm ơn đã mời|kam eun da meuï|多謝邀請|do1 ze6 jiu1 cing2|do tsé yiou tsing|Salamat sa imbitasyon|sa-la-mat sa im-bi-ta-syone
cadeau|rencontre|🎁|C'est un petit cadeau|Gamay nga regalo|ga-maï nga ré-ga-lo|Một món quà nhỏ|mot mone koua gno|小小心意|siu2 siu2 sam1 ji3|siou siou sam yi|Maliit na regalo|ma-li-it na ré-ga-lo
chaussures|rencontre|👟|J'enlève mes chaussures ?|Huboon nako akong sapatos?|hou-bo-on na-ko a-kong sa-pa-tos ?|Có cần cởi giày không?|co keun keuï yaï khom ?|使唔使除鞋？|sai2 m4 sai2 ceoi4 haai4|saï m saï tseuï haï ?|Huhubarin ko ba ang sapatos?|hou-hou-ba-rin ko ba ang sa-pa-tos ?
grandmere|famille|👵|Grand-mère|Lola|lo-la|Bà|ba|嫲嫲|maa4 maa4|ma ma|Lola|lo-la
grandpere|famille|👴|Grand-père|Lolo|lo-lo|Ông|ong|爺爺|je4 je4|yé yé|Lolo|lo-lo
garcon|famille|👦|Garçon|Lalaki|la-la-ki|Con trai|con traï|男仔|naam4 zai2|nam tsaï|Lalaki|la-la-ki
fille|famille|👧|Fille|Babaye|ba-ba-yé|Con gái|con gaï|女仔|neoi5 zai2|neuï tsaï|Babae|ba-ba-é
adorable|famille|🥹|Votre enfant est adorable !|Cute kaayo imong anak!|kiout ka-a-yo i-mong a-nak !|Con bạn dễ thương quá!|con ban yé theuong koua !|你個仔好得意！|nei5 go3 zai2 hou2 dak1 ji3|néï ko tsaï hô tak yi !|Ang cute ng anak mo!|ang kiout nang a-nak mo !
jouer|famille|🧸|Il peut jouer avec vos enfants ?|Pwede siya makigdula sa inyong mga anak?|pwé-dé si-ya ma-kig-dou-la sa in-yong ma-nga a-nak ?|Bé chơi với các con bạn được không?|bé tcheuï veuï kak con ban deuok khom ?|佢可唔可以同你啲小朋友玩？|keoi5 ho2 m4 ho2 ji5 tung4 nei5 di1 siu2 pang4 jau5 waan2|keuï ho m ho yi toung néï ti siou pang yaou wan ?|Puwede ba siyang makipaglaro?|pou-wé-dé ba si-yang ma-ki-pag-la-ro ?
quelage|bebe|🎂|Quel âge a-t-il ?|Pila na ang iyang edad?|pi-la na ang i-yang é-dad ?|Bé mấy tuổi?|bé méï touoï ?|佢幾多歲？|keoi5 gei2 do1 seoi3|keuï kéï do seuï ?|Ilang taon na siya?|i-lang ta-on na si-ya ?
lait|bebe|🥛|Du lait|Gatas|ga-tas|Sữa|seua|奶|naai5|naï|Gatas|ga-tas
laitpoudre|bebe|🍼|Lait en poudre|Gatas nga pulbos|ga-tas nga poul-bos|Sữa bột|seua bot|奶粉|naai5 fan2|naï fan|Gatas na pulbos|ga-tas na poul-bos
biberon|bebe|🍼|Biberon|Botelya|bo-tél-ya|Bình sữa|binh seua|奶樽|naai5 zeon1|naï tseun|Bote|bo-té
eauchaude|bebe|♨️|Un peu d'eau chaude ?|Gamay nga init nga tubig?|ga-maï nga i-nit nga tou-big ?|Cho xin nước nóng|tcho sin neuok nong|唔該俾啲熱水|m4 goi1 bei2 di1 jit6 seoi2|m goï béï ti yit seuï|Mainit na tubig po?|ma-i-nit na tou-big po ?
couches|bebe|🧷|Couches|Diaper|daï-per|Tã|ta|尿片|niu6 pin2|niou pine|Diaper|daï-per
lingettes|bebe|🧻|Lingettes|Wet wipes|wèt waïps|Khăn ướt|khan euot|濕紙巾|sap1 zi2 gan1|sap tsi kan|Wet wipes|wèt waïps
changer|bebe|🚼|Où puis-je changer sa couche ?|Asa ko pwede mag-ilis sa iyang diaper?|a-sa ko pwé-dé mag i-lis sa i-yang daï-per ?|Thay tã ở đâu được?|thaï ta eu daou deuok ?|邊度可以換尿片？|bin1 dou6 ho2 ji5 wun6 niu6 pin2|bin dou ho yi woun niou pine ?|Saan puwedeng magpalit ng diaper?|sa-an pou-wé-déng mag-pa-lit nang daï-per ?
pipi|bebe|🚽|Il doit faire pipi !|Mangihi siya!|ma-ngi-hi si-ya !|Bé cần đi tè!|bé keun di tè !|佢要去廁所！|keoi5 jiu3 heoi3 ci3 so2|keuï yiou heuï tsi so !|Iihi siya!|i-i-hi si-ya !
faim|bebe|🍽️|Il a faim|Gigutom siya|gi-gou-tom si-ya|Bé đói rồi|bé doï roï|佢肚餓|keoi5 tou5 ngo6|keuï tô ngo|Gutom siya|gou-tom si-ya
soif|bebe|🥤|Il a soif|Giuhaw siya|gi-ou-haou si-ya|Bé khát nước|bé khat neuok|佢口渴|keoi5 hau2 hot3|keuï haou hot|Nauuhaw siya|na-ou-ou-haou si-ya
fatigue|bebe|🥱|Il est fatigué|Kapoy na siya|ka-poï na si-ya|Bé mệt rồi|bé mét roï|佢好攰|keoi5 hou2 gui6|keuï hô kouï|Pagod na siya|pa-god na si-ya
timide|bebe|🙈|Il est un peu timide|Maulawon siya|ma-ou-la-won si-ya|Bé hơi nhát|bé heuï gnat|佢有啲怕醜|keoi5 jau5 di1 paa3 cau2|keuï yaou ti pa tsaou|Mahiyain siya|ma-hi-ya-in si-ya
animaux|bebe|🐾|Il adore les animaux|Ganahan kaayo siya og mga hayop|ga-na-han ka-a-yo si-ya og ma-nga ha-yop|Bé rất thích động vật|bé reut thitch dong veut|佢好鍾意動物|keoi5 hou2 zung1 ji3 dung6 mat6|keuï hô tsoung yi doung mat|Mahilig siya sa hayop|ma-hi-lig si-ya sa ha-yop
airejeux|bebe|🛝|Il y a une aire de jeux ?|Naa bay dulaanan diri?|na-a baï dou-la-a-nan di-ri ?|Có khu vui chơi không?|co khou vouï tcheuï khom ?|附近有冇遊樂場？|fu6 gan6 jau5 mou5 jau4 lok6 coeng4|fou kan yaou mô yaou lok tseung ?|May palaruan ba dito?|maï pa-la-rou-an ba di-to ?
chaisehaute|bebe|🪑|Une chaise haute ?|Naa moy high chair?|na-a moï haï tchèr ?|Có ghế cho em bé không?|co gué tcho em bé khom ?|有冇BB櫈？|jau5 mou5 bi4 bi1 dang3|yaou mô bi bi dang ?|May high chair po ba?|maï haï tchèr po ba ?
poussette|bebe|🛒|Poussette|Stroller|strol-leur|Xe đẩy em bé|sé déï em bé|BB車|bi4 bi1 ce1|bi bi tsé|Stroller|strol-leur
cremesolaire|bebe|🧴|Crème solaire|Sunblock|seune-blok|Kem chống nắng|kem tchong nang|防曬|fong4 saai3|fong saï|Sunblock|seune-blok
menu|manger|📋|La carte, s'il vous plaît|Palihug, ang menu|pa-li-houg ang mé-nou|Cho xin thực đơn|tcho sin theuk deun|唔該，餐牌|m4 goi1 caan1 paai2|m goï tsan païe|Pahingi po ng menu|pa-hi-ngi po nang mé-nou
table3|manger|🍴|Une table pour trois|Lamesa para sa tulo|la-mé-sa pa-ra sa tou-lo|Bàn cho ba người|ban tcho ba ngueuoï|三位|saam1 wai2|sam waï|Mesa para sa tatlo|mé-sa pa-ra sa tat-lo
cestquoi|manger|🧐|Qu'est-ce que c'est ?|Unsa ni?|oun-sa ni ?|Cái này là gì?|kaï naï la yi ?|呢個係乜嘢？|ni1 go3 hai6 mat1 je5|ni ko haï mat yé ?|Ano ito?|a-no i-to ?
conseil|manger|⭐|Qu'est-ce qui est bon ici ?|Unsay lami diri?|oun-saï la-mi di-ri ?|Món nào ngon?|mone nao ngone ?|有咩推介？|jau5 me1 teoi1 gaai3|yaou mé teuï kaï ?|Ano ang masarap dito?|a-no ang ma-sa-rap di-to ?
sansviande|manger|🥗|Sans viande|Walay karne|wa-laï kar-né|Không có thịt|khom co thit|唔要肉|m4 jiu3 juk6|m yiou youk|Walang karne|wa-lang kar-né
sanssucre|manger|🍬|Sans sucre|Walay asukal|wa-laï a-sou-kal|Không đường|khom deuong|走糖|zau2 tong4|tsaou tong|Walang asukal|wa-lang a-sou-kal
peuepice|manger|🌶️|Un tout petit peu épicé|Gamay ra nga halang|ga-maï ra nga ha-lang|Cay ít thôi|kaï it thoï|少少辣|siu2 siu2 laat6|siou siou lat|Konting anghang lang|kon-ting ang-hang lang
pourenfant|manger|🧒|Pas épicé, c'est pour l'enfant|Ayaw halanga, para sa bata|a-yaou ha-la-nga pa-ra sa ba-ta|Không cay, cho em bé|khom kaï tcho em bé|唔要辣，俾小朋友食|m4 jiu3 laat6 bei2 siu2 pang4 jau5 sik6|m yiou lat béï siou pang yaou sik|Walang anghang, para sa bata|wa-lang ang-hang pa-ra sa ba-ta
emporter|manger|🥡|À emporter|Take out|téïk aout|Mang về|mang vé|拎走|ling1 zau2|ling tsaou|Take out|téïk aout
surplace|manger|🪑|Sur place|Dine in|daïn ine|Ăn ở đây|an eu déï|喺度食|hai2 dou6 sik6|haï dou sik|Dine in|daïn ine
encoreun|manger|☝️|Encore un, s'il vous plaît|Usa pa, palihug|ou-sa pa pa-li-houg|Thêm một cái nữa|thém mot kaï neua|唔該，再嚟一個|m4 goi1 zoi3 lai4 jat1 go3|m goï tsoï laï yat ko|Isa pa po|i-sa pa po
assez|manger|🙅|Ça suffit, merci|Igo na, salamat|i-go na sa-la-mat|Đủ rồi, cảm ơn|dou roï kam eun|夠喇，唔該|gau3 laa3 m4 goi1|kaou la m goï|Tama na po, salamat|ta-ma na po sa-la-mat
jaifaim|manger|😋|J'ai faim|Gigutom ko|gi-gou-tom ko|Tôi đói|toï doï|我肚餓|ngo5 tou5 ngo6|ngo tô ngo|Gutom na ako|gou-tom na a-ko
jaisoif|manger|💦|J'ai soif|Giuhaw ko|gi-ou-haou ko|Tôi khát|toï khat|我口渴|ngo5 hau2 hot3|ngo haou hot|Nauuhaw ako|na-ou-ou-haou a-ko
cafe|manger|☕|Café|Kape|ka-pé|Cà phê|ka fé|咖啡|gaa3 fe1|ka fé|Kape|ka-pé
cafeglace|manger|🧋|Café au lait glacé|Iced coffee nga naay gatas|aïst kof-fi nga na-aï ga-tas|Cà phê sữa đá|ka fé seua da|凍奶啡|dung3 naai5 fe1|doung naï fé|Iced coffee na may gatas|aïst kof-fi na maï ga-tas
the|manger|🍵|Thé|Tsa|tsa|Trà|tra|茶|caa4|tsa|Tsaa|tsa-a
biere|manger|🍺|Une bière|Usa ka beer|ou-sa ka bir|Một chai bia|mot tchaï bi-a|一支啤酒|jat1 zi1 be1 zau2|yat tsi bé tsaou|Isang beer|i-sang bir
jus|manger|🧃|Jus de fruit|Juice|djous|Nước ép|neuok ép|果汁|gwo2 zap1|kwo tsap|Juice|djous
eaubouteille|manger|🚰|Eau en bouteille|Mineral water|mi-né-ral wa-teur|Nước suối|neuok souoï|樽裝水|zeon1 zong1 seoi2|tseun tsong seuï|Mineral water|mi-né-ral wa-teur
glace|manger|🍦|Une glace|Sorbetes|sor-bé-tés|Kem|kem|雪糕|syut3 gou1|syut kô|Ice cream|aïs krim
pain|manger|🥖|Pain|Pan|pan|Bánh mì|banh mi|麵包|min6 baau1|mine paou|Tinapay|ti-na-paï
oeuf|manger|🥚|Œuf|Itlog|it-log|Trứng|treung|蛋|daan2|tan|Itlog|it-log
porc|manger|🥓|Porc|Baboy|ba-boï|Thịt heo|thit hé-o|豬肉|zyu1 juk6|tsu youk|Baboy|ba-boï
boeuf|manger|🥩|Bœuf|Baka|ba-ka|Thịt bò|thit bo|牛肉|ngau4 juk6|ngaou youk|Baka|ba-ka
crevettes|manger|🦐|Crevettes|Pasayan|pa-sa-yan|Tôm|tome|蝦|haa1|ha|Hipon|hi-pon
legumes|manger|🥦|Légumes|Utanon|ou-ta-non|Rau|raou|菜|coi3|tsoï|Gulay|gou-laï
soupe|manger|🍲|Soupe|Sabaw|sa-baou|Canh|kanh|湯|tong1|tong|Sabaw|sa-baou
nouilles|manger|🍜|Nouilles|Pansit|pan-sit|Mì|mi|麵|min6|mine|Pansit|pan-sit
fruits|manger|🍇|Fruits|Prutas|prou-tas|Trái cây|traï keï|生果|saang1 gwo2|sang kwo|Prutas|prou-tas
ananas|manger|🍍|Ananas|Pinya|pin-ya|Thơm|theum|菠蘿|bo1 lo4|po lo|Pinya|pin-ya||dans le Nord on dit « dứa »
pasteque|manger|🍉|Pastèque|Pakwan|pak-wan|Dưa hấu|yeua heou|西瓜|sai1 gwaa1|saï kwa|Pakwan|pak-wan
cuillere|manger|🥄|Une cuillère|Kutsara|kout-sa-ra|Muỗng|mouong|匙羹|ci4 gang1|tsi kang|Kutsara|kout-sa-ra
fourchette|manger|🍴|Une fourchette|Tinidor|ti-ni-dor|Nĩa|nia|叉|caa1|tsa|Tinidor|ti-ni-dor
serviettes|manger|🧻|Des serviettes en papier|Tissue|ti-chou|Khăn giấy|khan yéï|紙巾|zi2 gan1|tsi kan|Tissue|ti-chou
dernierprix|marche|🏷️|C'est votre dernier prix ?|Last price na?|last praïs na ?|Giá cuối bao nhiêu?|ya couoï bao gnieou ?|最平幾多？|zeoi3 peng4 gei2 do1|tseuï péng kéï do ?|Last price na po?|last praïs na po ?
pour100|marche|💵|Pour 100, d'accord ?|Usa ka gatos na lang?|ou-sa ka ga-tos na lang ?|Một trăm được không?|mot tram deuok khom ?|一百蚊得唔得？|jat1 baak3 man1 dak1 m4 dak1|yat pak man tak m tak ?|Isang daan na lang po?|i-sang da-an na lang po ?
deuxpour|marche|✌️|Deux pour combien ?|Pila ang duha?|pi-la ang dou-ha ?|Hai cái bao nhiêu?|haï kaï bao gnieou ?|兩個幾多錢？|loeng5 go3 gei2 do1 cin2|leung ko kéï do tsine ?|Magkano ang dalawa?|mag-ka-no ang da-la-wa ?
regarde|marche|👀|Je regarde seulement|Tan-aw lang ko|tan-aou lang ko|Tôi chỉ xem thôi|toï tchi sém thoï|我睇吓先|ngo5 tai2 haa5 sin1|ngo taï ha sine|Tumitingin lang po|tou-mi-ti-ngin lang po
couleur|marche|🎨|Vous l'avez en une autre couleur ?|Naa pay laing kolor?|na-a paï la-ing ko-lor ?|Có màu khác không?|co maou khak khom ?|有冇第二隻色？|jau5 mou5 dai6 ji6 zek3 sik1|yaou mô taï yi tsék sik ?|May ibang kulay po ba?|maï i-bang kou-laï po ba ?
plusgrand|marche|⬆️|Plus grand|Mas dako|mas da-ko|Lớn hơn|leun heun|大啲|daai6 di1|daï ti|Mas malaki|mas ma-la-ki
pluspetit|marche|⬇️|Plus petit|Mas gamay|mas ga-maï|Nhỏ hơn|gno heun|細啲|sai3 di1|saï ti|Mas maliit|mas ma-li-it
monnaie|marche|🪙|Vous avez la monnaie ?|Naa kay sukli?|na-a kaï souk-li ?|Có tiền thối không?|co tien thoï khom ?|有冇散紙？|jau5 mou5 saan2 zi2|yaou mô san tsi ?|May barya po ba?|maï bar-ya po ba ?
pasmonnaie|marche|🚫|Je n'ai pas de monnaie|Wala koy gamay nga kwarta|wa-la koï ga-maï nga kwar-ta|Tôi không có tiền lẻ|toï khom co tien lé|我冇散紙|ngo5 mou5 saan2 zi2|ngo mô san tsi|Wala akong barya|wa-la a-kong bar-ya
especes|marche|💶|En espèces|Cash|kach|Tiền mặt|tien mat|現金|jin6 gam1|yine kam|Cash|kach
carte|marche|💳|Je peux payer par carte ?|Pwede ang card?|pwé-dé ang kard ?|Trả bằng thẻ được không?|tra bang thé deuok khom ?|可唔可以碌卡？|ho2 m4 ho2 ji5 luk1 kaat1|ho m ho yi louk kat ?|Puwede po ba ang card?|pou-wé-dé po ba ang kard ?
recu|marche|🧾|Un reçu, s'il vous plaît|Resibo, palihug|ré-si-bo pa-li-houg|Cho tôi hóa đơn|tcho toï hoa deun|唔該俾張單我|m4 goi1 bei2 zoeng1 daan1 ngo5|m goï béï tseung tan ngo|Resibo po|ré-si-bo po
marchelieu|marche|🧺|Le marché|Merkado|mér-ka-do|Chợ|tcheu|街市|gaai1 si5|kaï si|Palengke|pa-lèng-ké
ouvert|marche|🔓|C'est ouvert ?|Abli ba?|ab-li ba ?|Có mở cửa không?|co meu keua khom ?|開咗未？|hoi1 zo2 mei6|hoï tso méï ?|Bukas ba?|bou-kas ba ?
ferme|marche|🔒|C'est fermé|Sirado|si-ra-do|Đóng cửa rồi|dong keua roï|閂咗|saan1 zo2|san tso|Sarado|sa-ra-do
atm|marche|🏧|Où y a-t-il un distributeur ?|Asa may ATM?|a-sa maï é-ti-èm ?|Cây ATM ở đâu?|keï a-té-èm eu daou ?|邊度有櫃員機？|bin1 dou6 jau5 gwai6 jyun4 gei1|bin dou yaou kwaï yune kéï ?|Saan may ATM?|sa-an maï é-ti-èm ?
sim|marche|📶|Une carte SIM|SIM card|sim kard|Sim điện thoại|sim diène thoaï|電話卡|din6 waa2 kaat1|dine wa kat|SIM card|sim kard
recharge|marche|🔋|Recharge de crédit téléphone|Load|lod|Nạp tiền điện thoại|nap tien diène thoaï|增值|zang1 zik6|tsang tsik|Load|lod
n20|nombres|💯|Vingt|Kawhaan|ka-wa-an|Hai mươi|haï meuoï|二十|ji6 sap6|yi sap|Dalawampu|da-la-wam-pou|les prix se disent souvent en anglais (twenty)
n50|nombres|💯|Cinquante|Kalim-an|ka-lim-an|Năm mươi|nam meuoï|五十|ng5 sap6|ng sap|Limampu|li-mam-pou|les prix se disent souvent en anglais (fifty)
n100|nombres|💯|Cent|Usa ka gatos|ou-sa ka ga-tos|Một trăm|mot tram|一百|jat1 baak3|yat pak|Isang daan|i-sang da-an
n200|nombres|💯|Deux cents|Duha ka gatos|dou-ha ka ga-tos|Hai trăm|haï tram|兩百|loeng5 baak3|leung pak|Dalawang daan|da-la-wang da-an
n500|nombres|💯|Cinq cents|Lima ka gatos|li-ma ka ga-tos|Năm trăm|nam tram|五百|ng5 baak3|ng pak|Limang daan|li-mang da-an
n1000|nombres|💯|Mille|Usa ka libo|ou-sa ka li-bo|Một ngàn|mot ngan|一千|jat1 cin1|yat tsine|Isang libo|i-sang li-bo||dans le Nord : « một nghìn »
n10k|nombres|💸|10 000 dongs (« 10 k »)|||Mười ngàn|meuoï ngan||||||au Vietnam, les prix se disent en milliers : « mười ngàn »
n20k|nombres|💸|20 000 dongs|||Hai mươi ngàn|haï meuoï ngan
n50k|nombres|💸|50 000 dongs|||Năm mươi ngàn|nam meuoï ngan
n100k|nombres|💸|100 000 dongs|||Một trăm ngàn|mot tram ngan
n200k|nombres|💸|200 000 dongs|||Hai trăm ngàn|haï tram ngan
n500k|nombres|💸|500 000 dongs|||Năm trăm ngàn|nam tram ngan
fievre|urgence|🌡️|Il a de la fièvre|Hilantan siya|hi-lan-tan si-ya|Bé bị sốt|bé bi sot|佢發燒|keoi5 faat3 siu1|keuï fat siou|May lagnat siya|maï lag-nat si-ya
diarrhee|urgence|🚽|Diarrhée|Kalibanga|ka-li-ba-nga|Tiêu chảy|tiéou tchaï|肚屙|tou5 o1|tô o|Pagtatae|pag-ta-ta-é
vomi|urgence|🤮|Il a vomi|Nagsuka siya|nag-sou-ka si-ya|Bé bị ói|bé bi oï|佢嘔咗|keoi5 au2 zo2|keuï aou tso|Nagsuka siya|nag-sou-ka si-ya
malici|urgence|👇|J'ai mal ici|Sakit diri|sa-kit di-ri|Tôi đau ở đây|toï daou eu déï|我呢度痛|ngo5 ni1 dou6 tung3|ngo ni dou toung|Masakit dito|ma-sa-kit di-to
maltete|urgence|🤕|Mal à la tête|Sakit sa ulo|sa-kit sa ou-lo|Đau đầu|daou deou|頭痛|tau4 tung3|taou toung|Masakit ang ulo|ma-sa-kit ang ou-lo
malventre|urgence|😣|Mal au ventre|Sakit sa tiyan|sa-kit sa ti-yan|Đau bụng|daou boung|肚痛|tou5 tung3|tô toung|Masakit ang tiyan|ma-sa-kit ang ti-yan
toux|urgence|😷|Toux|Ubo|ou-bo|Ho|ho|咳|kat1|kat|Ubo|ou-bo
piqure|urgence|🦟|Piqûre d'insecte|Gipaak sa insekto|gi-pa-ak sa in-sék-to|Bị côn trùng cắn|bi kone troung kan|俾蟲咬|bei2 cung4 ngaau5|béï tsoung ngaou|Kagat ng insekto|ka-gat nang in-sék-to
blessure|urgence|🩹|Une blessure / coupure|Samad|sa-mad|Vết thương|vét theuong|傷口|soeng1 hau2|seung haou|Sugat|sou-gat
coupdesoleil|urgence|🔥|Coup de soleil|Nasunog sa adlaw|na-sou-nog sa ad-laou|Cháy nắng|tchaï nang|曬傷|saai3 soeng1|saï seung|Sunog sa araw|sou-nog sa a-raou
medicament|urgence|💊|Médicament|Tambal|tam-bal|Thuốc|thouok|藥|joek6|yeuk|Gamot|ga-mot
paracetamol|urgence|💊|Paracétamol|Paracetamol|pa-ra-sé-ta-mol|Thuốc hạ sốt|thouok ha sot|必理痛|bit1 lei5 tung3|pit léï toung|Paracetamol|pa-ra-sé-ta-mol|souvent vendu sous le nom « Biogesic »||marque Panadol
rehydratation|urgence|🧂|Sels de réhydratation|Oresol|o-ré-sol|Oresol|o-ré-sol|補水鹽|bou2 seoi2 jim4|pou seuï yim|Oresol|o-ré-sol
antimoustique|urgence|🦟|Antimoustique|Mosquito lotion|mos-ki-to lo-chone|Thuốc chống muỗi|thouok tchong mouoï|驅蚊水|keoi1 man1 seoi2|keuï man seuï|Mosquito lotion|mos-ki-to lo-chone|la marque « Off » est connue partout
hopitalproche|urgence|🏥|Où est l'hôpital le plus proche ?|Asa ang pinakaduol nga ospital?|a-sa ang pi-na-ka-dou-ol nga os-pi-tal ?|Bệnh viện gần nhất ở đâu?|bénh viène geun gneut eu daou ?|最近嘅醫院喺邊？|zeoi3 kan5 ge3 ji1 jyun2 hai2 bin1|tseuï kan ké yi yune haï bin ?|Saan ang pinakamalapit na ospital?|sa-an ang pi-na-ka-ma-la-pit na os-pi-tal ?
ambulance|urgence|🚑|Appelez une ambulance !|Tawag og ambulansya!|ta-wag og am-bou-lan-sya !|Gọi xe cứu thương!|goï sé keou theuong !|叫白車！|giu3 baak6 ce1|kiou pak tsé !|Tumawag ng ambulansya!|tou-ma-wag nang am-bou-lan-sya !
police|urgence|👮|Police|Pulis|pou-lis|Công an|kong an|警察|ging2 caat3|king tsat|Pulis|pou-lis
perdu|urgence|🧭|Je suis perdu|Nawala ko|na-wa-la ko|Tôi bị lạc|toï bi lak|我蕩失路|ngo5 dong6 sat1 lou6|ngo dong sat lô|Naliligaw ako|na-li-li-gaou a-ko
enfantperdu|urgence|😱|Je ne trouve plus mon enfant !|Nawala akong anak!|na-wa-la a-kong a-nak !|Tôi bị lạc con!|toï bi lak con !|我個仔唔見咗！|ngo5 go3 zai2 m4 gin3 zo2|ngo ko tsaï m guine tso !|Nawawala ang anak ko!|na-wa-wa-la ang a-nak ko !
vole|urgence|🎒|On m'a volé|Gikawatan ko|gi-ka-wa-tan ko|Tôi bị mất cắp|toï bi meut kap|我俾人偷嘢|ngo5 bei2 jan4 tau1 je5|ngo béï yan taou yé|Ninakawan ako|ni-na-ka-wan a-ko
passeport|urgence|🛂|Passeport|Pasaporte|pa-sa-por-té|Hộ chiếu|ho tchiéou|護照|wu6 ziu3|wou tsiou|Pasaporte|pa-sa-por-té
urgent|urgence|⚠️|C'est urgent !|Emerhensya ni!|é-mér-hén-sya ni !|Khẩn cấp!|kheun keup !|好急！|hou2 gap1|hô kap !|Emergency ito!|i-meur-djèn-si i-to !
attention|urgence|✋|Attention !|Amping!|am-ping !|Cẩn thận!|keun theun !|小心！|siu2 sam1|siou sam !|Ingat!|i-ngat !
telephoner|urgence|📞|Je peux téléphoner ?|Pwede ko makitawag?|pwé-dé ko ma-ki-ta-wag ?|Cho tôi mượn điện thoại?|tcho toï meuone diène thoaï ?|借個電話用吓得唔得？|ze3 go3 din6 waa2 jung6 haa5 dak1 m4 dak1|tsé ko dine wa young ha tak m tak ?|Puwede pong makitawag?|pou-wé-dé pong ma-ki-ta-wag ?
combienpour|transport|🧭|Combien pour aller à… ?|Pila padulong sa…?|pi-la pa-dou-long sa… ?|Đi … bao nhiêu tiền?|di … bao gnieou tien ?|去…幾多錢？|heoi3 … gei2 do1 cin2|heuï… kéï do tsine ?|Magkano papunta sa…?|mag-ka-no pa-poun-ta sa… ?
loin|transport|🏞️|C'est loin ?|Layo ba?|la-yo ba ?|Có xa không?|co sa khom ?|遠唔遠？|jyun5 m4 jyun5|yune m yune ?|Malayo ba?|ma-la-yo ba ?
pres|transport|📌|C'est tout près|Duol ra|dou-ol ra|Gần thôi|geun thoï|好近|hou2 kan5|hô kan|Malapit lang|ma-la-pit lang
apied|transport|🚶|À pied|Baktas|bak-tas|Đi bộ|di bo|行路|haang4 lou6|hang lô|Lakad|la-kad
ici|transport|📍|Ici|Diri|di-ri|Ở đây|eu déï|呢度|ni1 dou6|ni dou|Dito|di-to
labas|transport|👉|Là-bas|Didto|did-to|Ở đó|eu do|嗰度|go2 dou6|ko dou|Doon|do-on
tournez|transport|↪️|Tournez ici|Liko diri|li-ko di-ri|Quẹo ở đây|kwèo eu déï|喺度轉|hai2 dou6 zyun3|haï dou tsyune|Liko dito|li-ko di-to
moinsvite|transport|🐌|Moins vite, s'il vous plaît|Hinay-hinay lang og dagan|hi-naï hi-naï lang og da-gan|Chạy chậm thôi|tchaï tcheum thoï|唔該揸慢啲|m4 goi1 zaa1 maan6 di1|m goï tsa man ti|Dahan-dahan lang po|da-han da-han lang po
adresse|transport|🏠|Voici l'adresse|Mao ni ang address|ma-o ni ang a-drès|Đây là địa chỉ|déï la dia tchi|呢個係地址|ni1 go3 hai6 dei6 zi2|ni ko haï déï tsi|Ito ang address|i-to ang a-drès
surlacarte|transport|🗺️|Montrez-moi sur la carte|Ipakita sa mapa|i-pa-ki-ta sa ma-pa|Chỉ trên bản đồ giúp tôi|tchi trén ban do youp toï|喺地圖指俾我睇|hai2 dei6 tou4 zi2 bei2 ngo5 tai2|haï déï tô tsi béï ngo taï|Pakituro sa mapa|pa-ki-tou-ro sa ma-pa
billet|transport|🎫|Un billet pour…|Usa ka tiket padulong sa…|ou-sa ka ti-két pa-dou-long sa…|Một vé đi…|mot vé di…|一張飛去…|jat1 zoeng1 fei1 heoi3|yat tseung féï heuï…|Isang tiket papunta sa…|i-sang ti-két pa-poun-ta sa…
heuredepart|transport|🕑|Ça part à quelle heure ?|Unsang orasa mobiya?|oun-sang o-ra-sa mo-bi-ya ?|Mấy giờ chạy?|méï yeu tchaï ?|幾點開？|gei2 dim2 hoi1|kéï dim hoï ?|Anong oras aalis?|a-nong o-ras a-a-lis ?
bus|transport|🚌|Bus|Bus|bous|Xe buýt|sé bouit|巴士|baa1 si2|pa si|Bus|bous
garebus|transport|🚏|Gare routière|Bus terminal|bous teur-mi-nal|Bến xe|bén sé|巴士總站|baa1 si2 zung2 zaam6|pa si tsoung tsam|Bus terminal|bous teur-mi-nal
bateau|transport|⛴️|Bateau / ferry|Barko|bar-ko|Phà|fa|渡輪|dou6 leon4|dou leun|Barko|bar-ko
port|transport|⚓|Le port|Pantalan|pan-ta-lan|Bến tàu|bén taou|碼頭|maa5 tau4|ma taou|Pantalan|pan-ta-lan
aeroport|transport|🛫|Aéroport|Airport|èr-port|Sân bay|seun baï|機場|gei1 coeng4|kéï tseung|Paliparan|pa-li-pa-ran
taxi|transport|🚕|Taxi|Taxi|tak-si|Tắc xi|tak si|的士|dik1 si2|tik si|Taxi|tak-si
compteur|transport|⏱️|Avec le compteur, s'il vous plaît|Palihug, i-metro|pa-li-houg i-mé-tro|Bật đồng hồ giúp tôi|beut dong ho youp toï|||| Metro po|mé-tro po
motolocation|transport|🛵|Louer un scooter|Mag-renta og motor|mag rén-ta og mo-tor|Thuê xe máy|thoué sé maï|租電單車|zou1 din6 daan1 ce1|tsô dine tan tsé|Magrenta ng motor|mag-rén-ta nang mo-tor
voiture|transport|🚗|Louer une voiture|Mag-renta og sakyanan|mag rén-ta og sak-ya-nan|Thuê xe hơi|thoué sé heuï|租車|zou1 ce1|tsô tsé|Magrenta ng kotse|mag-rén-ta nang kot-sé
essence|transport|⛽|Essence|Gasolina|ga-so-li-na|Xăng|sang|汽油|hei3 jau4|héï yaou|Gasolina|ga-so-li-na
plage|transport|🏖️|La plage|Baybayon|baï-ba-yon|Bãi biển|baï biène|沙灘|saa1 taan1|sa tan|Dalampasigan|da-lam-pa-si-gan
octopus|transport|💳|Carte Octopus (transports HK)|||||八達通|baat3 daat6 tung1|pat tat toung
mtr|transport|🚇|Métro (MTR)|||||港鐵|gong2 tit3|kong tit
chambre|hebergement|🛏️|Vous avez une chambre ?|Naa moy kwarto?|na-a moï kwar-to ?|Còn phòng không?|kone fong khom ?|有冇房？|jau5 mou5 fong2|yaou mô fong ?|May kuwarto po ba?|maï kou-war-to po ba ?
reservation|hebergement|📝|J'ai une réservation|Naa koy reservation|na-a koï ré-sèr-véï-chone|Tôi đã đặt phòng|toï da dat fong|我訂咗房|ngo5 deng6 zo2 fong2|ngo téng tso fong|May reservation ako|maï ré-sèr-véï-chone a-ko
parnuit|hebergement|🌙|Combien la nuit ?|Pila usa ka gabii?|pi-la ou-sa ka ga-bi-i ?|Một đêm bao nhiêu?|mot dém bao gnieou ?|一晚幾多錢？|jat1 maan5 gei2 do1 cin2|yat man kéï do tsine ?|Magkano isang gabi?|mag-ka-no i-sang ga-bi ?
troisnuits|hebergement|3️⃣|Pour trois nuits|Tulo ka gabii|tou-lo ka ga-bi-i|Ba đêm|ba dém|三晚|saam1 maan5|sam man|Tatlong gabi|tat-long ga-bi
grandlit|hebergement|🛌|Un grand lit|Dakong higdaanan|da-kong hig-da-a-nan|Giường đôi|yeuong doï|雙人床|soeng1 jan4 cong4|seung yan tsong|Malaking kama|ma-la-king ka-ma
litbebe|hebergement|👶|Un lit pour bébé ?|Naa moy kuna?|na-a moï kou-na ?|Có giường cho em bé không?|co yeuong tcho em bé khom ?|有冇BB床？|jau5 mou5 bi4 bi1 cong4|yaou mô bi bi tsong ?|May kuna po ba?|maï kou-na po ba ?
ventilateur|hebergement|🌀|Ventilateur|Bentilador|bén-ti-la-dor|Quạt|kwat|風扇|fung1 sin3|foung sine|Bentilador|bén-ti-la-dor
moustiquaire|hebergement|🕸️|Moustiquaire|Moskitero|mos-ki-té-ro|Mùng|moung|蚊帳|man1 zoeng3|man tseung|Kulambo|kou-lam-bo
douchechaude|hebergement|🚿|Il y a de l'eau chaude ?|Naa bay init nga tubig?|na-a baï i-nit nga tou-big ?|Có nước nóng không?|co neuok nong khom ?|有冇熱水？|jau5 mou5 jit6 seoi2|yaou mô yit seuï ?|May mainit na tubig ba?|maï ma-i-nit na tou-big ba ?
wifi|hebergement|📶|Le mot de passe du wifi ?|Unsa ang password sa wifi?|oun-sa ang pas-weurd sa waï-faï ?|Mật khẩu wifi là gì?|meut kheou waï-faï la yi ?|wifi密碼係乜嘢？|waai1 faai1 mat6 maa5 hai6 mat1 je5|waï faï mat ma haï mat yé ?|Ano ang password ng wifi?|a-no ang pas-weurd nang waï-faï ?
servietteb|hebergement|🧖|Une serviette de bain|Tualya|tou-al-ya|Khăn tắm|khan tam|毛巾|mou4 gan1|mô kan|Tuwalya|tou-wal-ya
cle|hebergement|🔑|La clé|Yawe|ya-wé|Chìa khóa|tchia khoa|鎖匙|so2 si4|so si|Susi|sou-si
piscine|hebergement|🏊|Il y a une piscine ?|Naa bay swimming pool?|na-a baï swi-ming poul ?|Có hồ bơi không?|co ho beuï khom ?|有冇泳池？|jau5 mou5 wing6 ci4|yaou mô wing tsi ?|May swimming pool ba?|maï swi-ming poul ba ?
petitdej|hebergement|🥐|Le petit-déjeuner est compris ?|Apil na ang pamahaw?|a-pil na ang pa-ma-haou ?|Có bao gồm bữa sáng không?|co bao gom beua sang khom ?|包唔包早餐？|baau1 m4 baau1 zou2 caan1|paou m paou tsô tsan ?|Kasama na ba ang almusal?|ka-sa-ma na ba ang al-mou-sal ?
lessive|hebergement|🧺|Vous faites la lessive ?|Naa moy laundry?|na-a moï lon-dri ?|Có giặt đồ không?|co yat do khom ?|有冇洗衫服務？|jau5 mou5 sai2 saam1 fuk6 mou6|yaou mô saï sam fouk mô ?|May laundry ba?|maï lon-dri ba ?
checkout|hebergement|🕚|On doit partir à quelle heure ?|Unsang orasa ang check-out?|oun-sang o-ra-sa ang tchèk-aout ?|Mấy giờ trả phòng?|méï yeu tra fong ?|幾點退房？|gei2 dim2 teoi3 fong2|kéï dim teuï fong ?|Anong oras ang check-out?|a-nong o-ras ang tchèk-aout ?
bagages|hebergement|🧳|Vous pouvez garder nos sacs ?|Pwede ibilin among bag diri?|pwé-dé i-bi-lin a-mong bag di-ri ?|Gửi hành lý được không?|gueuï hanh li deuok khom ?|可唔可以寄存行李？|ho2 m4 ho2 ji5 gei3 cyun4 hang4 lei5|ho m ho yi kéï tsyune hang léï ?|Puwede bang iwan ang bag namin?|pou-wé-dé bang i-wan ang bag na-min ?
probleme|hebergement|🛠️|Il y a un problème dans la chambre|Naay problema sa kwarto|na-aï pro-blé-ma sa kwar-to|Phòng có vấn đề|fong co veun dé|間房有啲問題|gaan1 fong2 jau5 di1 man6 tai4|kan fong yaou ti man taï|May problema sa kuwarto|maï pro-blé-ma sa kou-war-to
coupure|hebergement|🕯️|Il n'y a plus de courant|Brownout|braoun-aout|Cúp điện rồi|coup diène roï|停電|ting4 din6|ting dine|Brownout|braoun-aout|coupures fréquentes, ça revient vite
savon|hebergement|🧼|Savon|Sabon|sa-bon|Xà bông|sa bong|番梘|faan1 gaan2|fan kan|Sabon|sa-bon
papiertoilette|hebergement|🧻|Papier toilette|Tissue|ti-chou|Giấy vệ sinh|yéï vé sinh|廁紙|ci3 zi2|tsi tsi|Tissue|ti-chou
aujourdhui|temps|📆|Aujourd'hui|Karon|ka-ron|Hôm nay|home naï|今日|gam1 jat6|kam yat|Ngayon|nga-yon
demain|temps|➡️|Demain|Ugma|oug-ma|Ngày mai|ngaï maï|聽日|ting1 jat6|ting yat|Bukas|bou-kas
hier|temps|⬅️|Hier|Gahapon|ga-ha-pon|Hôm qua|home koua|尋日|cam4 jat6|tsam yat|Kahapon|ka-ha-pon
maintenant|temps|⏰|Maintenant|Karon dayon|ka-ron da-yon|Bây giờ|béï yeu|而家|ji4 gaa1|yi ka|Ngayon na|nga-yon na
plustard|temps|⏳|Plus tard|Unya|oun-ya|Lát nữa|lat neua|遲啲|ci4 di1|tsi ti|Mamaya|ma-ma-ya
matin|temps|🌅|Le matin|Buntag|boun-tag|Buổi sáng|bouoï sang|朝早|ziu1 zou2|tsiou tsô|Umaga|ou-ma-ga
apresmidi|temps|🌤️|L'après-midi|Hapon|ha-pon|Buổi chiều|bouoï tchiéou|下晝|haa6 zau3|ha tsaou|Hapon|ha-pon
soir|temps|🌆|Le soir|Gabii|ga-bi-i|Buổi tối|bouoï toï|夜晚|je6 maan5|yé man|Gabi|ga-bi
quelleheure|temps|🕰️|Quelle heure est-il ?|Unsa nang orasa?|oun-sa nang o-ra-sa ?|Mấy giờ rồi?|méï yeu roï ?|而家幾點？|ji4 gaa1 gei2 dim2|yi ka kéï dim ?|Anong oras na?|a-nong o-ras na ?
huitheures|temps|🕗|À huit heures|Alas otso|a-las ot-so|Lúc tám giờ|louk tam yeu|八點|baat3 dim2|pat dim|Alas otso|a-las ot-so|les heures se disent en espagnol (alas otso, alas dos…)
unjour|temps|1️⃣|Un jour|Usa ka adlaw|ou-sa ka ad-laou|Một ngày|mot ngaï|一日|jat1 jat6|yat yat|Isang araw|i-sang a-raou
semaine|temps|🗓️|Une semaine|Usa ka semana|ou-sa ka sé-ma-na|Một tuần|mot touane|一個禮拜|jat1 go3 lai5 baai3|yat ko laï paï|Isang linggo|i-sang ling-go
vite|temps|⚡|Vite !|Dali!|da-li !|Nhanh lên!|gnanh lén !|快啲！|faai3 di1|faï ti !|Bilis!|bi-lis !
retard|temps|🏃|On est en retard|Late na mi|léït na mi|Chúng tôi trễ rồi|tchoung toï tré roï|我哋遲到喇|ngo5 dei6 ci4 dou3 laa3|ngo déï tsi tô la|Late na kami|léït na ka-mi
chaud|temps|🥵|Il fait chaud !|Init kaayo!|i-nit ka-a-yo !|Nóng quá!|nong koua !|好熱！|hou2 jit6|hô yit !|Ang init!|ang i-nit !
froid|temps|🥶|Il fait froid|Bugnaw|boug-naou|Lạnh quá|lanh koua|好凍|hou2 dung3|hô doung|Malamig|ma-la-mig
typhon|nature|🌀|Typhon|Bagyo|bag-yo|Bão|baô|颱風|toi4 fung1|toï foung|Bagyo|bag-yo
ile|nature|🏝️|Île|Isla|is-la|Đảo|daô|島|dou2|dô|Isla|is-la
montagne|nature|⛰️|Montagne|Bukid|bou-kid|Núi|nouï|山|saan1|san|Bundok|boun-dok
cascade|nature|💦|Cascade|Busay|bou-saï|Thác nước|thak neuok|瀑布|buk6 bou3|pouk pô|Talon|ta-lon
riviere|nature|🏞️|Rivière|Suba|sou-ba|Sông|song|河|ho4|ho|Ilog|i-log
arbre|nature|🌳|Arbre|Kahoy|ka-hoï|Cây|keï|樹|syu6|syu|Puno|pou-no
fleur|nature|🌸|Fleur|Bulak|bou-lak|Hoa|hoa|花|faa1|fa|Bulaklak|bou-lak-lak
sable|nature|🏖️|Sable|Balas|ba-las|Cát|kat|沙|saa1|sa|Buhangin|bou-ha-ngin
coquillage|nature|🐚|Coquillage|Kinhason|kin-ha-son|Vỏ sò|vo so|貝殼|bui3 hok3|bouï hok|Kabibe|ka-bi-bé
corail|nature|🪸|Corail|Bahura|ba-hou-ra|San hô|san ho|珊瑚|saan1 wu4|san wou|Bahura|ba-hou-ra
vagues|nature|🌊|Il y a des vagues ?|Balod ba?|ba-lod ba ?|Có sóng không?|co song khom ?|有冇浪？|jau5 mou5 long6|yaou mô long ?|Malaki ba ang alon?|ma-la-ki ba ang a-lon ?
nager|nature|🏊|On va nager !|Langoy ta!|la-ngoï ta !|Đi bơi nào!|di beuï nao !|去游水！|heoi3 jau4 seoi2|heuï yaou seuï !|Langoy tayo!|la-ngoï ta-yo !
snorkeling|nature|🤿|Snorkeling|Snorkeling|snor-keu-ling|Lặn ngắm san hô|lan ngam san ho|浮潛|fau4 cim4|faou tsim|Snorkeling|snor-keu-ling
dauphin|nature|🐬|Dauphin|Lumod|lou-mod|Cá heo|ka hé-o|海豚|hoi2 tyun4|hoï tyune|Lumba-lumba|loum-ba loum-ba
requinbaleine|nature|🦈|Requin-baleine|Tuki|tou-ki|Cá mập voi|ka meup voï|鯨鯊|king4 saa1|king sa|Butanding|bou-tan-ding
singe|nature|🐒|Singe|Unggoy|oung-goï|Con khỉ|con khi|馬騮|maa5 lau1|ma laou|Unggoy|oung-goï
oiseau|nature|🐦|Oiseau|Langgam|lang-gam|Con chim|con tchim|雀仔|zoek3 zai2|tseuk tsaï|Ibon|i-bon
crabe|nature|🦀|Crabe|Alimango|a-li-man-go|Cua|koua|蟹|haai5|haï|Alimango|a-li-man-go
gecko|nature|🦎|Gecko|Tiki|ti-ki|Thằn lằn|than lan|壁虎|bik1 fu2|pik fou|Butiki|bou-ti-ki
tarsier|nature|🐒|Tarsier (Bohol)|Mamag|ma-mag||||||Mamag|ma-mag
canard|nature|🦆|Canard|Itik|i-tik|Con vịt|con vit|鴨|aap3|ap|Itik|i-tik
cochon|nature|🐖|Cochon|Baboy|ba-boï|Con heo|con hé-o|豬|zyu1|tsu|Baboy|ba-boï
moustique|nature|🦟|Moustique|Lamok|la-mok|Muỗi|mouoï|蚊|man1|man|Lamok|la-mok
etoiles|nature|✨|Les étoiles|Bituon|bi-tou-on|Ngôi sao|ngoï saô|星星|sing1 sing1|sing sing|Bituin|bi-tou-in
lune|nature|🌙|La lune|Bulan|bou-lan|Mặt trăng|mat trang|月亮|jyut6 loeng6|yut leung|Buwan|bou-wan
`;
  const ids = new Set(window.MOTS.map((m) => m.id));
  L.trim().split("\n").forEach((ligne) => {
    const c = ligne.split("|").map((x) => x.trim());
    const [id, cat, e, fr, ct, cp, vt, vp, yt, yj, yp, tt, tp, n1, n2, n3] = c;
    if (!id || ids.has(id)) return;
    const m = { id, cat, e, fr };
    if (ct) m.ceb = { t: ct, ph: cp, ...(n1 ? { note: n1 } : {}) };
    if (vt) m.vi = { t: vt, ph: vp, ...(n2 ? { note: n2 } : {}) };
    if (yt) m.yue = { t: yt, jp: yj, ph: yp, ...(n3 ? { note: n3 } : {}) };
    if (tt) m.tl = { t: tt, ph: tp };
    // note du vietnamien seule (lignes sans cebuano)
    if (!ct && vt && n1) m.vi.note = n1;
    window.MOTS.push(m); ids.add(id);
  });
})();
