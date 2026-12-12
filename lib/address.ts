import type { ThaiAddress } from "@/lib/types";

export function blankAddress(partial?: Partial<ThaiAddress>): ThaiAddress {
  return {
    nameTh: partial?.nameTh ?? "",
    nameEn: partial?.nameEn ?? "",
    number: partial?.number ?? "",
    moo: partial?.moo ?? "",
    soi: partial?.soi ?? "",
    road: partial?.road ?? "",
    tambon: partial?.tambon ?? "",
    amphoe: partial?.amphoe ?? "เมืองเชียงใหม่",
    province: partial?.province ?? "เชียงใหม่",
    postcode: partial?.postcode ?? "",
    mapsQuery: partial?.mapsQuery ?? "Chiang Mai",
  };
}

export function formatThaiAddress(address: ThaiAddress): string {
  const street = [
    address.number,
    address.moo ? `หมู่ ${address.moo}` : "",
    address.soi ? `ซอย${address.soi}` : "",
    address.road ? `ถนน${address.road}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const district = [address.tambon ? `ตำบล${address.tambon}` : "", address.amphoe ? `อำเภอ${address.amphoe}` : ""]
    .filter(Boolean)
    .join(" ");

  const province = [address.province ? `จังหวัด${address.province}` : "", address.postcode].filter(Boolean).join(" ");

  return [address.nameTh, street, district, province].filter((line) => line.trim().length > 0).join("\n");
}

export function mapsUrl(address: ThaiAddress): string {
  const query = address.mapsQuery.trim() || formatThaiAddress(address) || "Chiang Mai";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function whatsAppUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function lineUrl(message: string): string {
  return `https://line.me/R/msg/text/?${encodeURIComponent(message)}`;
}
