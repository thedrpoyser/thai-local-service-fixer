import type { CategoryId, Politeness, Script } from "@/lib/types";

const SCRIPTS: Record<Exclude<CategoryId, "custom">, Record<Politeness, Script>> = {
  immigration: {
    khrap: {
      thai: "สวัสดีครับ ผมต้องการรายงานตัว 90 วันครับ รบกวนบอกเอกสารที่ต้องใช้ เวลาเปิดทำการ และว่าวันนี้ยังมีคิวไหมครับ ขอบคุณมากครับ",
      phonetic:
        "sà-wàt-dii khráp. phǒm dtông-gaan raai-ngaan dtuua gâo-sìp wan khráp. róp-guuan bòk èek-gà-sǎan thîi dtông chái, wee-laa bpèrt tham-gaan, láe wâa wan-níi yang mii khiiu mǎi khráp. khòp-khun mâak khráp.",
      english:
        "Hello. I need to file my 90-day report. Please tell me which documents to bring, your opening hours, and whether you still have queue tickets today. Thank you very much.",
    },
    kha: {
      thai: "สวัสดีค่ะ ฉันต้องการรายงานตัว 90 วันค่ะ รบกวนบอกเอกสารที่ต้องใช้ เวลาเปิดทำการ และว่าวันนี้ยังมีคิวไหมคะ ขอบคุณมากค่ะ",
      phonetic:
        "sà-wàt-dii khâ. chǎn dtông-gaan raai-ngaan dtuua gâo-sìp wan khâ. róp-guuan bòk èek-gà-sǎan thîi dtông chái, wee-laa bpèrt tham-gaan, láe wâa wan-níi yang mii khiiu mǎi khá. khòp-khun mâak khâ.",
      english:
        "Hello. I need to file my 90-day report. Please tell me which documents to bring, your opening hours, and whether you still have queue tickets today. Thank you very much.",
    },
  },
  handyman: {
    khrap: {
      thai: "สวัสดีครับ แอร์ในห้องผมไม่เย็น แล้วก็มีน้ำหยดครับ ผมอยู่แถวนิมมาน อยากได้ช่างวันนี้หรือพรุ่งนี้เช้าครับ รบกวนบอกราคาเข้าดู และช่องทางติดต่อช่างด้วยครับ ขอบคุณครับ",
      phonetic:
        "sà-wàt-dii khráp. aaen nai hông phǒm mâi yen, láew gôr mii náam yòt khráp. phǒm yùu thǎaeo nim-maan, yàak dâai châang wan-níi rǔe phrûng-níi cháao khráp. róp-guuan bòk raa-khaa khâo duu, láe chông thaang dtìt-dtòr châang dûay khráp. khòp-khun khráp.",
      english:
        "Hello. The air conditioner in my room is not cold, and it is dripping. I am around Nimman and I need a technician today or tomorrow morning. Please tell me the inspection price and how to reach the technician. Thank you.",
    },
    kha: {
      thai: "สวัสดีค่ะ แอร์ในห้องฉันไม่เย็น แล้วก็มีน้ำหยดค่ะ ฉันอยู่แถวนิมมาน อยากได้ช่างวันนี้หรือพรุ่งนี้เช้าค่ะ รบกวนบอกราคาเข้าดู และช่องทางติดต่อช่างด้วยค่ะ ขอบคุณค่ะ",
      phonetic:
        "sà-wàt-dii khâ. aaen nai hông chǎn mâi yen, láew gôr mii náam yòt khâ. chǎn yùu thǎaeo nim-maan, yàak dâai châang wan-níi rǔe phrûng-níi cháao khâ. róp-guuan bòk raa-khaa khâo duu, láe chông thaang dtìt-dtòr châang dûay khâ. khòp-khun khâ.",
      english:
        "Hello. The air conditioner in my room is not cold, and it is dripping. I am around Nimman and I need a technician today or tomorrow morning. Please tell me the inspection price and how to reach the technician. Thank you.",
    },
  },
  scooter: {
    khrap: {
      thai: "สวัสดีครับ ผมอยากเช่าสกู๊ตเตอร์เกียร์อัตโนมัติ 125 หรือ 150 ซีซี ประมาณ 7 วันครับ ต้องการร้านที่ไม่เก็บพาสปอร์ตตัวจริง มีหมวกกันน็อก และบอกราคาประกันชัดเจนครับ รบกวนบอกราคาต่อวันกับที่อยู่ร้านด้วยครับ ขอบคุณครับ",
      phonetic:
        "sà-wàt-dii khráp. phǒm yàak châo sà-góo-dtêr gia àt-dtà-nó-mát nùeng-rói-yîi-sìp-hâa rǔe nùeng-rói-hâa-sìp see-see bprà-maan jèt wan khráp. dtông-gaan ráan thîi mâi gèp páat-sà-bpòt dtuua jing, mii mùak gan-nók, láe bòk raa-khaa bprà-gan chát-jeen khráp. róp-guuan bòk raa-khaa dtòr wan gàp thîi-yùu ráan dûay khráp. khòp-khun khráp.",
      english:
        "Hello. I would like to rent an automatic 125 or 150 cc scooter for about seven days. I want a shop that does not keep my original passport, includes helmets, and states the insurance price clearly. Please tell me the daily rate and the shop address. Thank you.",
    },
    kha: {
      thai: "สวัสดีค่ะ ฉันอยากเช่าสกู๊ตเตอร์เกียร์อัตโนมัติ 125 หรือ 150 ซีซี ประมาณ 7 วันค่ะ ต้องการร้านที่ไม่เก็บพาสปอร์ตตัวจริง มีหมวกกันน็อก และบอกราคาประกันชัดเจนค่ะ รบกวนบอกราคาต่อวันกับที่อยู่ร้านด้วยค่ะ ขอบคุณค่ะ",
      phonetic:
        "sà-wàt-dii khâ. chǎn yàak châo sà-góo-dtêr gia àt-dtà-nó-mát nùeng-rói-yîi-sìp-hâa rǔe nùeng-rói-hâa-sìp see-see bprà-maan jèt wan khâ. dtông-gaan ráan thîi mâi gèp páat-sà-bpòt dtuua jing, mii mùak gan-nók, láe bòk raa-khaa bprà-gan chát-jeen khâ. róp-guuan bòk raa-khaa dtòr wan gàp thîi-yùu ráan dûay khâ. khòp-khun khâ.",
      english:
        "Hello. I would like to rent an automatic 125 or 150 cc scooter for about seven days. I want a shop that does not keep my original passport, includes helmets, and states the insurance price clearly. Please tell me the daily rate and the shop address. Thank you.",
    },
  },
  clinic: {
    khrap: {
      thai: "สวัสดีครับ ผมเป็นชาวต่างชาติ ต้องการพบแพทย์ที่พูดภาษาอังกฤษได้ครับ รบกวนบอกว่าวันนี้มีคิวไหม ต้องใช้เอกสารอะไร และไปยังไงครับ ขอบคุณมากครับ",
      phonetic:
        "sà-wàt-dii khráp. phǒm bpen chaao dtàang châat, dtông-gaan póp phâaet thîi phûut phaa-sǎa ang-grìt dâai khráp. róp-guuan bòk wâa wan-níi mii khiiu mǎi, dtông chái èek-gà-sǎan à-rai, láe bpai yang-ngai khráp. khòp-khun mâak khráp.",
      english:
        "Hello. I am a foreigner and I need to see a doctor who speaks English. Please tell me if there is a queue today, which documents to bring, and how to get there. Thank you very much.",
    },
    kha: {
      thai: "สวัสดีค่ะ ฉันเป็นชาวต่างชาติ ต้องการพบแพทย์ที่พูดภาษาอังกฤษได้ค่ะ รบกวนบอกว่าวันนี้มีคิวไหมคะ ต้องใช้เอกสารอะไร และไปยังไงคะ ขอบคุณมากค่ะ",
      phonetic:
        "sà-wàt-dii khâ. chǎn bpen chaao dtàang châat, dtông-gaan póp phâaet thîi phûut phaa-sǎa ang-grìt dâai khâ. róp-guuan bòk wâa wan-níi mii khiiu mǎi khá, dtông chái èek-gà-sǎan à-rai, láe bpai yang-ngai khá. khòp-khun mâak khâ.",
      english:
        "Hello. I am a foreigner and I need to see a doctor who speaks English. Please tell me if there is a queue today, which documents to bring, and how to get there. Thank you very much.",
    },
  },
};

export function scriptFor(category: CategoryId, politeness: Politeness, customText: string): Script {
  if (category !== "custom") return SCRIPTS[category][politeness];

  const detail = customText.trim();
  if (politeness === "khrap") {
    return {
      thai: `สวัสดีครับ ผมต้องการความช่วยเหลือในเชียงใหม่ครับ เรื่อง ${detail} รบกวนแนะนำผู้ให้บริการที่ไว้ใจได้ บอกราคาคร่าว ๆ และวิธีติดต่อด้วยครับ ขอบคุณมากครับ`,
      phonetic: `sà-wàt-dii khráp. phǒm dtông-gaan kwaam chûay-lǔa nai chiang-mài khráp. rûang: ${detail}. róp-guuan náe-nam phûu hâi bor-rí-gaan thîi wái-jai dâai, bòk raa-khaa khrâao khrâao, láe wí-thii dtìt-dtòr dûay khráp. khòp-khun mâak khráp.`,
      english: `Hello. I need help in Chiang Mai with: ${detail}. Please recommend a trustworthy provider, a rough price, and how to contact them. Thank you very much.`,
    };
  }

  return {
    thai: `สวัสดีค่ะ ฉันต้องการความช่วยเหลือในเชียงใหม่ค่ะ เรื่อง ${detail} รบกวนแนะนำผู้ให้บริการที่ไว้ใจได้ บอกราคาคร่าว ๆ และวิธีติดต่อด้วยค่ะ ขอบคุณมากค่ะ`,
    phonetic: `sà-wàt-dii khâ. chǎn dtông-gaan kwaam chûay-lǔa nai chiang-mài khâ. rûang: ${detail}. róp-guuan náe-nam phûu hâi bor-rí-gaan thîi wái-jai dâai, bòk raa-khaa khrâao khrâao, láe wí-thii dtìt-dtòr dûay khâ. khòp-khun mâak khâ.`,
    english: `Hello. I need help in Chiang Mai with: ${detail}. Please recommend a trustworthy provider, a rough price, and how to contact them. Thank you very much.`,
  };
}
