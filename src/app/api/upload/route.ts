import { NextRequest, NextResponse } from "next/server";

import { uploadImageToDrive } from "@/lib/googleDrive";
// import { prisma } from "@/lib/prisma"; // Uncomment and adjust to persist uploads

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("image");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Файл не найден" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    const imageUrl = await uploadImageToDrive(buffer, file.name, file.type);

    // Example: save URL to DB
    // await prisma.productImage.create({
    //   data: { url: imageUrl, productId: "some-product-id" },
    // });

    return NextResponse.json({ url: imageUrl, success: true });
  } catch (error) {
    console.error("Ошибка загрузки", error);
    return NextResponse.json({ error: "Ошибка загрузки" }, { status: 500 });
  }
}
