import { NextResponse } from "next/server";
import { applicationSchema } from "@/lib/schemas";
import { connectToDatabase } from "@/lib/mongodb";
import { ApplicationModel } from "@/models/Application";

export async function POST(request: Request) {
  await new Promise((resolve) => setTimeout(resolve, 1000));

  try {
    const body = await request.json();
    const result = applicationSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Please review the application details." },
        { status: 400 }
      );
    }

    if (Math.random() < 0.1) {
      return NextResponse.json(
        { message: "We couldn't submit your application. Please try again." },
        { status: 503 }
      );
    }

    await connectToDatabase();

    const date = new Date();
    const yyyy = date.getUTCFullYear();
    const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(date.getUTCDate()).padStart(2, "0");
    const random = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "X");
    const reference = `APP-${yyyy}${mm}${dd}-${random}`;

    await ApplicationModel.create({
      ...result.data,
      reference,
      submittedAt: date,
    });

    return NextResponse.json({
      success: true,
      reference,
      submittedAt: date.toISOString(),
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { message: "Invalid submission. Please try again." },
        { status: 400 }
      );
    }

    const message = error instanceof Error ? error.message : "Database submission failed.";
    const mongoError = error as { code?: number; codeName?: string };

    if (mongoError.code === 8000 || mongoError.codeName === "AtlasError") {
      return NextResponse.json(
        { message: "MongoDB Atlas authentication failed. Check the database username and password in .env.local." },
        { status: 500 }
      );
    }

    if (mongoError.code === 73 || mongoError.codeName === "InvalidNamespace") {
      return NextResponse.json(
        { message: "MongoDB database configuration is invalid. Restart the server after correcting MONGODB_URI." },
        { status: 500 }
      );
    }

    if (message.includes("MONGODB_URI")) {
      return NextResponse.json(
        { message: "Database is not configured on the server." },
        { status: 500 }
      );
    }

    console.error("Application submission failed:", error);
    return NextResponse.json(
      { message: "We couldn't save your application. Please try again." },
      { status: 503 }
    );
  }
}
