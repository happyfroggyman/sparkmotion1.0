
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Upload, FileText, AlertCircle, CheckCircle } from 'lucide-react';

interface ImportStatus {
  id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  filename: string;
  error_log?: string;
}

export function ImportDatabaseSettings() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sourceSystem, setSourceSystem] = useState<string>('');
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState<ImportStatus | null>(null);
  const { toast } = useToast();
  const { profile } = useAuth();

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.name.endsWith('.sql')) {
      toast({
        title: 'Invalid file type',
        description: 'Please select a .sql file',
        variant: 'destructive'
      });
      return;
    }

    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB in bytes
    if (file.size > maxSize) {
      toast({
        title: 'File too large',
        description: 'File size must be less than 10MB',
        variant: 'destructive'
      });
      return;
    }

    setSelectedFile(file);
  };

  const handleImport = async () => {
    if (!selectedFile || !sourceSystem || !profile?.id) return;

    setImporting(true);
    setImportStatus(null);

    try {
      // Read file content
      const fileContent = await selectedFile.text();
      
      // Call the import edge function
      const { data, error } = await supabase.functions.invoke('import-sql', {
        body: {
          sqlContent: fileContent,
          filename: selectedFile.name,
          sourceSystem,
          fileSize: selectedFile.size
        }
      });

      if (error) throw error;

      if (data?.importId) {
        // Start polling for status updates
        pollImportStatus(data.importId);
        toast({
          title: 'Import started',
          description: 'Your database import has been queued for processing.'
        });
      }
    } catch (error: any) {
      console.error('Import error:', error);
      toast({
        title: 'Import failed',
        description: error.message || 'Failed to start import process',
        variant: 'destructive'
      });
      setImporting(false);
    }
  };

  const pollImportStatus = async (importId: string) => {
    const pollInterval = setInterval(async () => {
      try {
        const { data, error } = await supabase
          .from('data_imports')
          .select('*')
          .eq('id', importId)
          .single();

        if (error) throw error;

        setImportStatus(data);

        if (data.status === 'completed' || data.status === 'failed') {
          clearInterval(pollInterval);
          setImporting(false);
          
          if (data.status === 'completed') {
            toast({
              title: 'Import completed',
              description: `Successfully imported ${data.processed_records} records`
            });
          } else {
            toast({
              title: 'Import failed',
              description: data.error_log || 'Import process failed',
              variant: 'destructive'
            });
          }
        }
      } catch (error) {
        console.error('Error polling import status:', error);
        clearInterval(pollInterval);
        setImporting(false);
      }
    }, 2000); // Poll every 2 seconds
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Import Database
          </CardTitle>
          <CardDescription>
            Import your existing data from iClassPro or JackRabbit systems. Upload your exported .sql file to migrate students, classes, and parent information.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="source-system">Source System</Label>
            <Select value={sourceSystem} onValueChange={setSourceSystem}>
              <SelectTrigger>
                <SelectValue placeholder="Select your current system" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="iClassPro">iClassPro</SelectItem>
                <SelectItem value="JackRabbit">JackRabbit</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sql-file">SQL Export File</Label>
            <Input
              id="sql-file"
              type="file"
              accept=".sql"
              onChange={handleFileSelect}
              disabled={importing}
            />
            <p className="text-sm text-muted-foreground">
              Maximum file size: 10MB. Only .sql files are supported.
            </p>
          </div>

          {selectedFile && (
            <Alert>
              <FileText className="h-4 w-4" />
              <AlertTitle>File Ready</AlertTitle>
              <AlertDescription>
                {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
              </AlertDescription>
            </Alert>
          )}

          <Button 
            onClick={handleImport}
            disabled={!selectedFile || !sourceSystem || importing}
            className="w-full"
          >
            {importing ? 'Importing...' : 'Start Import'}
          </Button>
        </CardContent>
      </Card>

      {importStatus && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {importStatus.status === 'completed' ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : importStatus.status === 'failed' ? (
                <AlertCircle className="h-5 w-5 text-red-500" />
              ) : (
                <Upload className="h-5 w-5" />
              )}
              Import Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Progress</span>
                <span>{importStatus.progress}%</span>
              </div>
              <Progress value={importStatus.progress} className="w-full" />
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">File:</span> {importStatus.filename}
              </div>
              <div>
                <span className="font-medium">Status:</span> {importStatus.status}
              </div>
            </div>

            {importStatus.error_log && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error Details</AlertTitle>
                <AlertDescription>{importStatus.error_log}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Important Notes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>• The import process will automatically map your data to SparkMotion's format</p>
          <p>• Existing data will not be overwritten - duplicates will be skipped</p>
          <p>• Large imports may take several minutes to complete</p>
          <p>• You can safely close this page during import - the process will continue</p>
          <p>• Students and parents will be created with temporary passwords that they can reset</p>
        </CardContent>
      </Card>
    </div>
  );
}
