export const instructorKind = 'instructors';
export const instructorImageBucket = 'reage-instructor-images';
export const instructorIdPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export function instructorImagePath(id: string, imageKey: string) {
  return `/api/instructors/${id}/image?v=${encodeURIComponent(imageKey)}`;
}
