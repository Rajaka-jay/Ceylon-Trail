export type Guide = {
  id: number;
  title: string;
  slug: string;
  category: string;
  readTime: string;
  excerpt: string;
  image: string;
  content: string[];
};

export let guides: Guide[] = [];
export function setGuides(data: Guide[]) { guides = data; }
