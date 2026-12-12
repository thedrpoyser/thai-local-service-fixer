import type { ChatMessage, Politeness, Script } from "@/lib/types";

export const SHOP_REPLY: Script = {
  thai: "มีครับ 3 วัน 750 บาท มัดจำเงินสด 2,000 บาท ขี่ไปปายได้ครับ",
  phonetic: "mii khráp. sǎam wan jèt-rói-hâa-sìp bàat. mát-jam ngern sòt sǒng-phan bàat. khìi bpai bpai dâai khráp.",
  english: "Available! 3 days for 750 THB, 2,000 THB cash deposit, riding to Pai is OK.",
};

export function followUpFor(politeness: Politeness, providerThai: string): Script {
  const mentionsTrip = /ปาย|อินทนนท์|สะเมิง|750|มัดจำ|เงินสด/.test(providerThai);
  if (politeness === "khrap") {
    return mentionsTrip
      ? {
          thai: "ขอบคุณครับ รับเงื่อนไขนี้ครับ ขอรับรถพรุ่งนี้เช้า 10 โมง ได้ไหมครับ รบกวนเตรียมหมวกกันน็อก 2 ใบ และยืนยันว่ามัดจำเป็นเงินสด 2,000 บาท ไม่ยึดพาสปอร์ตครับ",
          phonetic:
            "khòp-khun khráp. ráp ngûan-khǎi níi khráp. khǎw ráp rót phrûng-níi cháao sìp mohng dâai mǎi khráp. róp-guuan dtriiam mùak gan-nók sǒng bai, láe yuen-yan wâa mát-jam bpen ngern sòt sǒng-phan bàat, mâi yút páat-sà-bpòt khráp.",
          english:
            "Thank you. I accept those terms. Can I pick the bike up tomorrow at 10:00? Please prepare two helmets, and confirm the deposit is 2,000 baht cash and you will not hold my passport.",
        }
      : {
          thai: "ขอบคุณครับ รบกวนยืนยันราคา 3 วัน มัดจำเงินสด และว่าขี่ไปปาย ดอยอินทนนท์ หรือสะเมิงได้ครับ ขอรับรถพรุ่งนี้เช้า 10 โมง พร้อมหมวกกันน็อก 2 ใบครับ",
          phonetic:
            "khòp-khun khráp. róp-guuan yuen-yan raa-khaa sǎam wan, mát-jam ngern sòt, láe wâa khìi bpai bpai, doi in-thá-non, rǔe sà-meeng dâai khráp. khǎw ráp rót phrûng-níi cháao sìp mohng, phráwm mùak gan-nók sǒng bai khráp.",
          english:
            "Thank you. Please confirm the 3-day price, the cash deposit, and that Pai, Doi Inthanon, or Samoeng are allowed. I would like to pick up tomorrow at 10:00 with two helmets.",
        };
  }
  return mentionsTrip
    ? {
        thai: "ขอบคุณค่ะ รับเงื่อนไขนี้ค่ะ ขอรับรถพรุ่งนี้เช้า 10 โมง ได้ไหมคะ รบกวนเตรียมหมวกกันน็อก 2 ใบ และยืนยันว่ามัดจำเป็นเงินสด 2,000 บาท ไม่ยึดพาสปอร์ตค่ะ",
        phonetic:
          "khòp-khun khâ. ráp ngûan-khǎi níi khâ. khǎw ráp rót phrûng-níi cháao sìp mohng dâai mǎi khá. róp-guuan dtriiam mùak gan-nók sǒng bai, láe yuen-yan wâa mát-jam bpen ngern sòt sǒng-phan bàat, mâi yút páat-sà-bpòt khâ.",
        english:
          "Thank you. I accept those terms. Can I pick the bike up tomorrow at 10:00? Please prepare two helmets, and confirm the deposit is 2,000 baht cash and you will not hold my passport.",
      }
    : {
        thai: "ขอบคุณค่ะ รบกวนยืนยันราคา 3 วัน มัดจำเงินสด และว่าขี่ไปปาย ดอยอินทนนท์ หรือสะเมิงได้ค่ะ ขอรับรถพรุ่งนี้เช้า 10 โมง พร้อมหมวกกันน็อก 2 ใบค่ะ",
        phonetic:
          "khòp-khun khâ. róp-guuan yuen-yan raa-khaa sǎam wan, mát-jam ngern sòt, láe wâa khìi bpai bpai, doi in-thá-non, rǔe sà-meeng dâai khâ. khǎw ráp rót phrûng-níi cháao sìp mohng, phráwm mùak gan-nók sǒng bai khâ.",
        english:
          "Thank you. Please confirm the 3-day price, the cash deposit, and that Pai, Doi Inthanon, or Samoeng are allowed. I would like to pick up tomorrow at 10:00 with two helmets.",
      };
}

export function shopReplyFrom(thai: string): Script {
  const trimmed = thai.trim();
  if (trimmed === SHOP_REPLY.thai) return SHOP_REPLY;
  return {
    thai: trimmed,
    phonetic: "",
    english: "Shop reply kept in Thai. Confirm the 3-day price, the cash deposit, and whether you may ride to Pai.",
  };
}

export function cleanThread(value: unknown): ChatMessage[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const messages: ChatMessage[] = [];
  for (const item of value.slice(0, 12)) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    if (row.role !== "assistant" && row.role !== "provider") continue;
    if (typeof row.thai !== "string" || typeof row.english !== "string") continue;
    const thai = row.thai.trim().slice(0, 500);
    const english = row.english.trim().slice(0, 500);
    if (!thai || !english) continue;
    const message: ChatMessage = {
      id: typeof row.id === "string" ? row.id.slice(0, 40) : crypto.randomUUID(),
      role: row.role,
      thai,
      english,
      at: typeof row.at === "number" ? row.at : Date.now(),
    };
    if (typeof row.phonetic === "string" && row.phonetic.trim()) message.phonetic = row.phonetic.trim().slice(0, 500);
    messages.push(message);
  }
  return messages;
}
