const base = import.meta.env.BASE_URL;

export const landscapes = [
  { slug: 'sigiriya', label: 'Sigiriya', image: 'sigiriya-landscape', mood: 'forest', caption: 'The rock fortress above the jungle' },
  { slug: 'ella', label: 'Ella', image: 'ella', mood: 'hills', caption: 'Nine arches through the hill country' },
  { slug: 'mirissa', label: 'Mirissa', image: 'mirissa', mood: 'coast', caption: 'The south coast meets the Indian Ocean' },
  { slug: 'yala', label: 'Yala', image: 'yala', mood: 'wild', caption: 'Where the dry zone meets the sea' },
  { slug: 'nuwara-eliya', label: 'Nuwara Eliya', image: 'nuwara-eliya', mood: 'hills', caption: 'High above the tea country' },
  { slug: 'galle-fort', label: 'Galle', image: 'galle-fort', mood: 'coast', caption: 'Ramparts on the edge of the ocean' },
  { slug: 'sinharaja', label: 'Sinharaja', image: 'sinharaja', mood: 'rain', caption: 'Inside the forest reserve' },
  { slug: 'jaffna', label: 'Jaffna', image: 'jaffna', mood: 'night', caption: 'The old fort on the northern peninsula' },
] as const;

export const imagePath = (name: string) => `${base}images/${name}.webp`;
// Substitute the licensed local photos for the known imported image URLs.
const importedPhotos: Record<string, string> = {
  "sigiriya": "https://traveltaleslanka.com/wp-content/uploads/2023/09/final-dl.beatsnoop.com-cjRkNX5r0K.jpg",
  "ella": "https://cdn.kimkim.com/files/a/images/5b45731b3cd0909d725e57fa311ddb109d87fecb/original-287ed71f475c9270e007a20f899e5c11.jpg",
  "galle-fort": "https://cdn.audleytravel.com/752/537/55/1333686-galle.jpg",
  "yala": "https://ceylonroute.com/images/blog/seo/v7/wildlife-safari.png",
  "mirissa": "https://images.unsplash.com/photo-1500375592092-40eb2168fd21",
  "anuradhapura": "https://images.unsplash.com/photo-1606293926075-69a00dbfde81",
  "kandy": "https://img.pac.ru/landmarks/497815/big/E8A15FD6C0A8801463A320158CF0A09F.jpg",
  "trincomalee": "https://travelnation.fr/sites/default/files/sri_lanka_nilaveli_beach_trincmalee.jpg",
  "horton-plains": "https://cdn.kimkim.com/files/a/images/6ba718a8f84c9b837bef3df0c7e8e1da956b587f/original-509176cf8378ab1408a3dafb1e74f719.jpg",
  "polonnaruwa": "https://images.unsplash.com/photo-1606293926075-69a00dbfde81",
  "arugam-bay": "https://static.wixstatic.com/media/1f9c98_26dea2141ace4719b0e2b153519aae77~mv2.jpg/v1/fill/w_960%2Ch_639%2Cal_c%2Cq_85%2Cenc_avif%2Cquality_auto/1f9c98_26dea2141ace4719b0e2b153519aae77~mv2.jpg",
  "minneriya": "https://upload.wikimedia.org/wikipedia/commons/4/4e/Elephants_by_the_water_%287568684536%29.jpg",
};

const replacedPublicPhotos: Record<string, string> = {
  sigiriya: 'https://www.atlasandboots.com/wp-content/uploads/2017/03/Sigiriya-Rock-Fortress-1.jpg',
  anuradhapura: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSTMZXeHBrSg_t-pbsq1XR2QCwaI5LxG9tuVFliFX98rw&s=10',
};

export function destinationPhoto(slug: string, editorialImage?: string | null) {
  if (editorialImage && editorialImage !== replacedPublicPhotos[slug] &&
    editorialImage.split('?')[0] !== importedPhotos[slug]) return editorialImage;
  if (slug === 'sigiriya') return imagePath('sigiriya-landscape');
  if (Object.hasOwn(importedPhotos, slug) || landscapes.some(scene => scene.slug === slug)) return imagePath(slug);
  return editorialImage || undefined;
}
