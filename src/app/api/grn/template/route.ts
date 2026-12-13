import { NextResponse } from "next/server";
import { generateGrnTemplateBuffer } from "@/lib/services/grn-excel";

export async function GET() {
  const buffer = generateGrnTemplateBuffer();
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="SPM_GRN_Template.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
