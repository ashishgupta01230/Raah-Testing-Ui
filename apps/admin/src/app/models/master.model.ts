export interface City {
  id: number;
  cityName: string;
  pincode: string;
  cid: number;
  countryName: string;
  sid: number;
  stateName: string;
  distId: number;
  districtName: string;
  isActive: boolean;
}

export interface CityFilterModel {
  pageIndex?: number;
  pageSize?: number;
  keyword?: string;
  sortingOrder?: string;
  colName?: string;
  CID?: number;
  SID?: number;
  DistId?: number;
  Active?: boolean;
}

export interface CityListResponse {
  items: City[];
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface UpdateCityPayload {
  [key: string]: unknown;
}

export interface Country {
  id: number;
  name: string;
  isActive: boolean;
}

export interface CountryFilterModel {
  pageIndex?: number;
  pageSize?: number;
  keyword?: string;
  sortingOrder?: string;
  colName?: string;
  Active?: boolean;
}

export interface CountryListResponse {
  items: Country[];
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface CountryPayload {
  [key: string]: unknown;
}

export interface UpdateCountryStatusPayload {
  [key: string]: unknown;
}

export interface District {
  id: number;
  name: string;
  cid: number;
  countryName: string;
  sid: number;
  stateName: string;
  isActive: boolean;
}

export interface DistrictFilterModel {
  pageIndex?: number;
  pageSize?: number;
  keyword?: string;
  sortingOrder?: string;
  colName?: string;
  CID?: number;
  SID?: number;
  Active?: boolean;
}

export interface DistrictListResponse {
  items: District[];
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface DistrictPayload {
  [key: string]: unknown;
}

export interface UpdateDistrictStatusPayload {
  [key: string]: unknown;
}

export interface State {
  id: number;
  name: string;
  cid: number;
  countryName: string;
  isActive: boolean;
}

export interface StateFilterModel {
  pageIndex?: number;
  pageSize?: number;
  keyword?: string;
  sortingOrder?: string;
  colName?: string;
  CID?: number;
  sActive?: boolean;
}

export interface StateListResponse {
  items: State[];
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface StatePayload {
  [key: string]: unknown;
}

export interface UpdateStateStatusPayload {
  [key: string]: unknown;
}

export interface VideoCategory {
  id: number;
  name: string;
  isActive: boolean;
}

export interface VideoMaster {
  id: number;
  title: string;
  url: string;
  categoryId: number;
  isActive: boolean;
}
