// app/api/foods/route.tsx
import { NextRequest, NextResponse } from "next/server";
import { db as adminDb } from "@/lib/firebaseAdmin"; // Ensure this path is correct

export async function GET(req: NextRequest) {
  try {
    const foodsCollectionRef = adminDb.collection("vegetable_fruit");
    const querySnapshot = await foodsCollectionRef.get();

    const foods: string[] = [];
    querySnapshot.forEach((doc) => {
      foods.push(doc.id);
    });

    return NextResponse.json({ foods }, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching foods:", error);
    return NextResponse.json(
      { message: "Failed to fetch foods", error: error.message },
      { status: 500 }
    );
  }
}