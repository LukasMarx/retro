import { Injectable } from '@angular/core';
import { RoomSnapshot } from './model';
import { exportFileName, toJson, toMarkdown } from './export-format';

const MARKDOWN_TYPE = 'text/markdown;charset=utf-8';
const JSON_TYPE = 'application/json;charset=utf-8';
const JSON_INDENT = 2;

@Injectable({ providedIn: 'root' })
export class ExportService {
  public copyMarkdown(snapshot: RoomSnapshot): Promise<void> {
    return navigator.clipboard.writeText(toMarkdown(snapshot));
  }

  public downloadMarkdown(snapshot: RoomSnapshot): void {
    this.download(exportFileName(snapshot, 'md'), toMarkdown(snapshot), MARKDOWN_TYPE);
  }

  public downloadJson(snapshot: RoomSnapshot): void {
    this.download(exportFileName(snapshot, 'json'), JSON.stringify(toJson(snapshot), null, JSON_INDENT), JSON_TYPE);
  }

  private download(fileName: string, content: string, type: string): void {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  }
}
