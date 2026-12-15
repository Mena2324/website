import type { PortfolioBackup } from '../types/folio';

export function downloadPortfolioBackup(backup: PortfolioBackup): void {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `menatalla-portfolio-backup-${dateStamp}.json`;
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

export function readJsonBackupFile(file: File): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        if (!text.trim()) {
          reject(new Error('The selected backup file is empty.'));
          return;
        }
        resolve(JSON.parse(text));
      } catch {
        reject(new Error('Invalid JSON file. Please choose a valid portfolio backup (.json).'));
      }
    };
    reader.readAsText(file);
  });
}
