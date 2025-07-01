import { isoContours } from 'marching-squares';
import simplify from 'simplify-js';

type Polygon = { id: string; label: string; points: number[] };

export function extractPolygons(
  mask2D: number[][],
  objects: any[],
  simplifyTolerance = 10.0, 
  minPoints = 10 //Minimum number of points
): Polygon[] {
  const polygons: Polygon[] = [];

  objects.forEach((obj: any, objIndex: number) => {
    const label = obj.label;
    const objectId = obj.object_id;

    const binaryMask: number[][] = mask2D.map(row =>
      row.map(val => (val === objectId ? 0 : 1))
    );

    const contours = isoContours(binaryMask, [0.5]);

    contours.forEach((contour, contourIdx) => {
      if (!Array.isArray(contour) || contour.length === 0) return;

      const outerRing = contour[0];
      const pointObjects = outerRing
        .filter(coord => Array.isArray(coord) && coord.length >= 2)
        .map(coord => ({ x: Number(coord[0]), y: Number(coord[1]) }))
        .filter(p => !isNaN(p.x) && !isNaN(p.y));

      const simplified = simplify(pointObjects, simplifyTolerance, true);
      const simplifiedPoints: number[] = simplified.flatMap(p => [p.x, p.y]);

      if (simplifiedPoints.length / 2 >= minPoints) {
        const id = `${objIndex}_${contourIdx}`;
        polygons.push({ id, label, points: simplifiedPoints });
      }
    });
  });

  return polygons;
}