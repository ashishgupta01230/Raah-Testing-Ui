import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '@org/api-services';
import { VideoCategory } from '../models/master.model';

@Injectable({ providedIn: 'root' })
export class VideoCategoryService {
  private readonly api = inject(ApiService);
  private readonly baseUrl = '/master/video-category';

  getList(): Observable<VideoCategory[]> {
    return this.api.get<VideoCategory[]>(this.baseUrl);
  }
}
