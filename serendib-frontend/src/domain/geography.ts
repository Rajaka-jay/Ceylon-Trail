export type GeographicRecord={latitude?:number|null;longitude?:number|null};
export function storedCoordinates(place:GeographicRecord){const {latitude,longitude}=place;return typeof latitude==='number'&&typeof longitude==='number'&&Number.isFinite(latitude)&&Number.isFinite(longitude)&&latitude>=-90&&latitude<=90&&longitude>=-180&&longitude<=180?{latitude,longitude}:null;}
