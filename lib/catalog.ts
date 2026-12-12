import type { CategoryId, Provider, Rule } from "@/lib/types";

export type Preset = {
  id: Exclude<CategoryId, "custom">;
  kicker: string;
  title: string;
  blurb: string;
  request: string;
  searchQuery: string;
};

export const PRESETS: Preset[] = [
  {
    id: "immigration",
    kicker: "Immigration",
    title: "90-Day Immigration Check-in",
    blurb: "TM.47 report, the Airport Road office, and the online window.",
    request: "File a 90-day residence report in Chiang Mai.",
    searchQuery: "Chiang Mai immigration office 90 day report TM47 Airport Road hours documents",
  },
  {
    id: "handyman",
    kicker: "Home",
    title: "Urgent AC Repair / Handyman",
    blurb: "Not cold, dripping, and who to call around Nimman.",
    request: "Find an air-conditioner technician near Nimman today.",
    searchQuery: "Chiang Mai air conditioner repair handyman HomePro onsite service Nimman",
  },
  {
    id: "scooter",
    kicker: "Wheels",
    title: "Trusted Scooter Rental",
    blurb: "Automatic bikes, no passport deposit, helmets included.",
    request: "Rent an automatic scooter in Chiang Mai for about a week.",
    searchQuery: "Chiang Mai scooter rental Nimman no passport deposit English insurance",
  },
  {
    id: "clinic",
    kicker: "Health",
    title: "English-Friendly Clinic",
    blurb: "A GP who speaks English, plus the hospitals with an ER.",
    request: "See an English-speaking doctor in Chiang Mai.",
    searchQuery: "English speaking clinic hospital Chiang Mai CM Mediclinic Chiang Mai Ram Bangkok Hospital",
  },
];

const RULES: Record<CategoryId, Rule[]> = {
  immigration: [
    {
      title: "It is a report, not a visa extension",
      detail:
        "Form TM.47 tells immigration you are still in Thailand. It does not extend your stay. The first report is 90 days after you enter. Later reports follow the date on your receipt. A trip abroad resets the count.",
    },
    {
      title: "File early online, or use the counter window",
      detail:
        "Online at tm47.immigration.go.th opens 15 days before the due date. File at least 7 days before that date so you satisfy both the published order and the online manual. At the counter you can report from 15 days before until 7 days after. A late report is commonly fined 2,000 baht. Confirm the fine at the office.",
    },
    {
      title: "Go to Airport Road, not Promenada",
      detail:
        "Chiang Mai Immigration is at 71 Moo 3, Airport Road, Suthep, 50200. Reported hours are Monday to Friday, 08:30–12:00 and 13:00–16:30, closed on public holidays. Older guides still send people to Promenada. That desk is not the office.",
    },
    {
      title: "What to carry",
      detail:
        "Bring your passport, the previous 90-day slip if you have one, and your address down to the tambon. TM.30 is the host's form, not yours. After a new passport, do the next report in person.",
    },
  ],
  handyman: [
    {
      title: "A published way to book a technician",
      detail:
        "HomePro lists onsite wall-AC inspection and repair at about 900 baht plus parts, booked through call center 1284. On their published menu, a visit within 40 km of the branch has no extra travel fee. Confirm the quote when you call.",
    },
    {
      title: "Say the symptom in one phrase",
      detail:
        "ไม่เย็น means it is not cold. น้ำหยด means it is dripping. เปิดไม่ติด means it will not start. มีกลิ่น means it smells. The voice note already says the Nimman case.",
    },
    {
      title: "Drips are often the drain",
      detail:
        "A clogged condensate line is the usual cause of water indoors. Ask whether the inspection fee is waived if you approve the repair. Shops do not all do this.",
    },
    {
      title: "Height and brand",
      detail:
        "Confirm they service your brand, and say which floor the unit is on. Work above about 3 meters can cost extra.",
    },
  ],
  scooter: [
    {
      title: "License before you ride",
      detail:
        "You need a Thai motorcycle license, or your home motorcycle license plus an International Driving Permit that includes motorcycles. Without that, a police fine is likely and the shop's insurance may not pay.",
    },
    {
      title: "Do not hand over your passport",
      detail:
        "Ask to leave a photo of the passport and a cash deposit. Photograph every existing scratch, both sides, before you leave the shop.",
    },
    {
      title: "Helmets and checkpoints",
      detail:
        "Helmets are mandatory. Checkpoints are common around Nimman and on the superhighway. Take two helmets if two people will ride.",
    },
    {
      title: "Ask what the insurance actually covers",
      detail:
        "Compulsory Por Ror Bor medical cover is small. Weekly prices are lower than seven times the daily rate. Fleet CNX lists scooters from 250 baht a day. Scooter Hub lists a Honda Click 160 from 450 baht a day.",
    },
  ],
  clinic: [
    {
      title: "Urgent versus ordinary",
      detail:
        "For anything urgent, Chiang Mai Ram and Bangkok Hospital Chiang Mai have emergency departments. Bring your passport. For an ordinary illness, an English-speaking GP clinic is usually enough.",
    },
    {
      title: "Who nomads actually use",
      detail:
        "CM Mediclinic is the calmer English GP visit. Chiang Mai Ram is central, on Boonruangrit Road. Bangkok Hospital Chiang Mai, on the superhighway, has an international desk. Private hospitals cost more.",
    },
    {
      title: "Pay, then claim",
      detail:
        "Most desks ask you to pay and claim travel insurance afterwards, unless your insurer has direct billing there. Keep every receipt and the medical certificate.",
    },
    {
      title: "A quieter hospital",
      detail:
        "McCormick Hospital on Kaew Nawarat Road (053 921 777) is the long-running mission hospital. It is often less expensive than Ram or Bangkok Hospital. Confirm the department before you go.",
    },
  ],
  custom: [
    {
      title: "Name the neighborhood",
      detail:
        "Put Nimman, the Old City, Santitham, or Hang Dong in the message. A shop cannot quote a visit from 'Chiang Mai' alone.",
    },
    {
      title: "LINE first, WhatsApp second",
      detail:
        "Most local shops reply on LINE. Some rental shops and hospital international desks use WhatsApp. The handoff buttons open either one with the Thai message filled in.",
    },
    {
      title: "Bills and counters",
      detail:
        "Electricity and water bills are often paid at 7-Eleven or the counter printed on the bill. Photograph the whole bill, including the barcode, before you leave the condo.",
    },
    {
      title: "Turn an English address into a Thai one",
      detail:
        "Thai forms want house number, moo, soi, road, tambon, amphoe, province, and postcode. The address card on the next step builds that block so you can paste it.",
    },
  ],
};

export function rulesFor(category: CategoryId): Rule[] {
  return RULES[category];
}

export function providersFor(category: CategoryId): Provider[] {
  if (category === "custom") return [customDesk];
  return PROVIDERS[category];
}

export function searchQueryFor(category: CategoryId, customText: string): string {
  if (category === "custom") return `${customText.trim()} Chiang Mai Thailand`;
  return PRESETS.find((preset) => preset.id === category)?.searchQuery ?? `${customText} Chiang Mai`;
}

const PROVIDERS: Record<Exclude<CategoryId, "custom">, Provider[]> = {
  immigration: [
    {
      id: "cm-immigration",
      name: "Chiang Mai Immigration Office",
      nameTh: "ตรวจคนเข้าเมืองจังหวัดเชียงใหม่",
      area: "Airport Road, Suthep",
      hours: "Mon–Fri 08:30–12:00 and 13:00–16:30",
      price: "The report is free. A late report is commonly fined.",
      phone: "053 201 755",
      url: "https://chiangmai.immigration.go.th/",
      why: "The official counter for in-person 90-day reports, extensions, and re-entry questions.",
      tags: ["Counter", "TM.47", "Official"],
      source: "curated",
      addressMode: "place",
      address: {
        nameTh: "ตรวจคนเข้าเมืองจังหวัดเชียงใหม่",
        nameEn: "Chiang Mai Immigration Office",
        number: "71",
        moo: "3",
        soi: "",
        road: "สนามบิน",
        tambon: "สุเทพ",
        amphoe: "เมืองเชียงใหม่",
        province: "เชียงใหม่",
        postcode: "50200",
        mapsQuery: "Chiang Mai Immigration Office 71 Moo 3 Airport Road Suthep",
      },
    },
    {
      id: "tm47-online",
      name: "TM.47 online report",
      nameTh: "แจ้ง 90 วันออนไลน์",
      area: "tm47.immigration.go.th",
      hours: "Open around the clock. Allow a few working days for the email.",
      price: "Free",
      url: "https://tm47.immigration.go.th/",
      why: "The official online desk. Use it when you are inside the early window and your passport has not just changed.",
      tags: ["Online", "Free", "TM.47"],
      source: "curated",
      addressMode: "your-address",
      address: {
        nameTh: "ที่อยู่ที่แจ้งในแบบ ตม.47",
        nameEn: "Address you report on TM.47",
        number: "",
        moo: "",
        soi: "",
        road: "",
        tambon: "",
        amphoe: "เมืองเชียงใหม่",
        province: "เชียงใหม่",
        postcode: "",
        mapsQuery: "Chiang Mai",
      },
    },
  ],
  handyman: [
    {
      id: "homepro-repair",
      name: "HomePro onsite repair",
      nameTh: "ช่างโฮมโปร",
      area: "Books a visit anywhere near a Chiang Mai branch",
      hours: "Call center 1284. Emergency handyman is advertised inside the service area.",
      price: "Wall-AC visit listed around 900 baht plus parts",
      phone: "1284",
      url: "https://www.homepro.co.th/homeservice/",
      why: "A real booking desk for AC repair, with a published price, instead of a random LINE contact.",
      tags: ["AC", "Call 1284", "Published rate"],
      source: "curated",
      addressMode: "your-address",
      address: {
        nameTh: "ที่อยู่หน้างาน",
        nameEn: "Address for the technician",
        number: "",
        moo: "",
        soi: "",
        road: "",
        tambon: "สุเทพ",
        amphoe: "เมืองเชียงใหม่",
        province: "เชียงใหม่",
        postcode: "50200",
        mapsQuery: "Nimmanhaemin Road Chiang Mai",
      },
    },
    {
      id: "homepro-store",
      name: "HomePro Chiang Mai",
      nameTh: "โฮมโปร เชียงใหม่",
      area: "Tha Sala, Super Highway",
      hours: "Walk-in parts and the service counter. Confirm today's hours.",
      price: "Parts at the store. Repair labor is quoted by the desk.",
      phone: "052 079 669",
      url: "https://www.homepro.co.th/",
      why: "The Chiang Mai branch if you would rather show the unit's model number at a counter.",
      tags: ["Walk-in", "Parts", "Super Highway"],
      source: "curated",
      addressMode: "place",
      address: {
        nameTh: "โฮมโปร เชียงใหม่",
        nameEn: "HomePro Chiang Mai",
        number: "496",
        moo: "",
        soi: "",
        road: "ซุปเปอร์ไฮเวย์เชียงใหม่-ลำปาง",
        tambon: "ท่าศาลา",
        amphoe: "เมืองเชียงใหม่",
        province: "เชียงใหม่",
        postcode: "50000",
        mapsQuery: "HomePro Chiang Mai 496 Super Highway Tha Sala",
      },
    },
  ],
  scooter: [
    {
      id: "scooter-hub",
      name: "Scooter Hub",
      nameTh: "สกู๊ตเตอร์ฮับ",
      area: "39 Chom Doi Road, Nimman",
      hours: "Message ahead. English spoken at the shop.",
      price: "Honda Click 160 from 450 baht/day, 2,400 baht/week on their site",
      phone: "065 348 0108",
      url: "https://www.scooterhubchiangmai.com/",
      why: "A Nimman shop that says it does not hold your passport and does not charge for light scratches.",
      tags: ["Nimman", "No passport hold", "English"],
      source: "curated",
      addressMode: "place",
      address: {
        nameTh: "สกู๊ตเตอร์ฮับ",
        nameEn: "Scooter Hub",
        number: "39",
        moo: "",
        soi: "",
        road: "ชมดอย",
        tambon: "สุเทพ",
        amphoe: "เมืองเชียงใหม่",
        province: "เชียงใหม่",
        postcode: "50200",
        mapsQuery: "Scooter Hub 39 Chom Doi Road Chiang Mai",
      },
    },
    {
      id: "fleet-cnx",
      name: "Fleet CNX",
      nameTh: "ฟลีต เชียงใหม่",
      area: "29 Nimmanhaemin Soi 17",
      hours: "Every day 10:00–19:00",
      price: "Scooters from 250 baht/day. Cash deposit, passport photo only.",
      url: "https://fleetcnx.com/",
      why: "Lists the license they expect, two helmets, and a deposit instead of your passport.",
      tags: ["Nimman Soi 17", "Deposit", "Daily 10–19"],
      source: "curated",
      addressMode: "place",
      address: {
        nameTh: "ฟลีต เชียงใหม่",
        nameEn: "Fleet CNX",
        number: "29",
        moo: "",
        soi: "นิมมานเหมินทร์ 17",
        road: "",
        tambon: "สุเทพ",
        amphoe: "เมืองเชียงใหม่",
        province: "เชียงใหม่",
        postcode: "50200",
        mapsQuery: "29 Nimmanhaemin Soi 17 Chiang Mai",
      },
    },
  ],
  clinic: [
    {
      id: "cm-mediclinic",
      name: "CM Mediclinic",
      nameTh: "ซีเอ็ม เมดิคลินิก",
      area: "Jed Yod–Yu Yen Soi 10, Chang Phueak",
      hours: "GP clinic. Call before you go.",
      price: "Private consultation. Ask the fee when you book.",
      phone: "080 536 2362",
      url: "https://www.cmmediclinic.com/",
      why: "The English-speaking GP clinic nomads use when it is not an emergency.",
      tags: ["GP", "English", "Chang Phueak"],
      source: "curated",
      addressMode: "place",
      address: {
        nameTh: "ซีเอ็ม เมดิคลินิก",
        nameEn: "CM Mediclinic",
        number: "155/28",
        moo: "2",
        soi: "เจ็ดยอด-ยุหยัง 10",
        road: "",
        tambon: "ช้างเผือก",
        amphoe: "เมืองเชียงใหม่",
        province: "เชียงใหม่",
        postcode: "50300",
        mapsQuery: "CM Mediclinic Jed Yod Yu Yen Soi 10 Chiang Mai",
      },
    },
    {
      id: "chiang-mai-ram",
      name: "Chiang Mai Ram Hospital",
      nameTh: "โรงพยาบาลเชียงใหม่ราม",
      area: "8 Boonruangrit Road, Si Phum",
      hours: "Outpatient by day. Emergency department overnight.",
      price: "Private hospital rates. Keep the receipts for insurance.",
      phone: "053 920 300",
      url: "https://www.chiangmairam.com/",
      why: "Central private hospital with an English-speaking international desk and an ER.",
      tags: ["Hospital", "ER", "Old City side"],
      source: "curated",
      addressMode: "place",
      address: {
        nameTh: "โรงพยาบาลเชียงใหม่ราม",
        nameEn: "Chiang Mai Ram Hospital",
        number: "8",
        moo: "",
        soi: "",
        road: "บุญเรืองฤทธิ์",
        tambon: "ศรีภูมิ",
        amphoe: "เมืองเชียงใหม่",
        province: "เชียงใหม่",
        postcode: "50200",
        mapsQuery: "Chiang Mai Ram Hospital 8 Boonruangrit Road",
      },
    },
    {
      id: "bangkok-hospital-cm",
      name: "Bangkok Hospital Chiang Mai",
      nameTh: "โรงพยาบาลกรุงเทพเชียงใหม่",
      area: "88/8 Moo 6, Mahidol Road",
      hours: "International desk and emergency department. Confirm the clinic.",
      price: "Highest of the private hospitals. Direct billing for some insurers.",
      phone: "052 089 888",
      url: "https://www.bangkokhospital-chiangmai.com/",
      why: "The international hospital on the superhighway, useful if you need a full ER and English paperwork.",
      tags: ["Hospital", "International", "ER"],
      source: "curated",
      addressMode: "place",
      address: {
        nameTh: "โรงพยาบาลกรุงเทพเชียงใหม่",
        nameEn: "Bangkok Hospital Chiang Mai",
        number: "88/8",
        moo: "6",
        soi: "",
        road: "มหิดล",
        tambon: "หนองป่าครั่ง",
        amphoe: "เมืองเชียงใหม่",
        province: "เชียงใหม่",
        postcode: "50000",
        mapsQuery: "Bangkok Hospital Chiang Mai Mahidol Road",
      },
    },
  ],
};

const customDesk: Provider = {
  id: "custom-desk",
  name: "Your Thai message",
  nameTh: "ข้อความของคุณ",
  area: "Chiang Mai",
  hours: "Send it when the shop is open",
  price: "Ask them to confirm before you agree",
  why: "Demo Mode does not invent a shop for a custom errand. The note is ready to paste into WhatsApp or LINE. Add EXA_API_KEY when you want a live shortlist.",
  tags: ["Custom", "Ready to send"],
  source: "curated",
  addressMode: "your-address",
  address: {
    nameTh: "ที่อยู่ของคุณ",
    nameEn: "Your Chiang Mai address",
    number: "",
    moo: "",
    soi: "",
    road: "",
    tambon: "",
    amphoe: "เมืองเชียงใหม่",
    province: "เชียงใหม่",
    postcode: "",
    mapsQuery: "Chiang Mai",
  },
};
