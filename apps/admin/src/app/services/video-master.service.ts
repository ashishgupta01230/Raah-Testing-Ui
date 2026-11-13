import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '@org/api-services';
import { VideoMaster } from '../models/master.model';

@Injectable({ providedIn: 'root' })
export class VideoMasterService {
  private readonly api = inject(ApiService);
  private readonly baseUrl = '/master/video-master';

  getList(): Observable<VideoMaster[]> {
    return this.api.get<VideoMaster[]>(this.baseUrl);
  }
}
