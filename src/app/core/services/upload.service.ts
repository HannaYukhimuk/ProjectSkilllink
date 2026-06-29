import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { ApiResponse } from '../models/topic.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class UploadService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = environment.apiUrl;

  uploadFile(file: File): Observable<ApiResponse<{ url: string }>> {
    const formData = new FormData();
    formData.append('file', file);

    console.log('Uploading file:', file.name, 'Size:', file.size, 'Type:', file.type);

    return this.http.post<ApiResponse<{ url: string }>>(`${this.API_URL}/Upload`, formData);
  }

  uploadFileWithProgress(file: File): Observable<number> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post(`${this.API_URL}/Upload`, formData, {
      reportProgress: true,
      observe: 'events'
    }).pipe(
      map((event: HttpEvent<any>) => {
        switch (event.type) {
          case HttpEventType.UploadProgress:
            const percentDone = Math.round(100 * event.loaded / (event.total || 1));
            console.log(`Upload progress: ${percentDone}%`);
            return percentDone;
          case HttpEventType.Response:
            console.log('Upload complete!');
            return 100;
          default:
            return 0;
        }
      })
    );
  }

}
