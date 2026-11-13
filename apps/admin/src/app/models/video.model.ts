export interface VideoCategoryDto {
  id: number;
  name: string;
  isActive: boolean;
}

export interface VideoMasterDto {
  id: number;
  title: string;
  url: string;
  categoryId: number;
  isActive: boolean;
}
