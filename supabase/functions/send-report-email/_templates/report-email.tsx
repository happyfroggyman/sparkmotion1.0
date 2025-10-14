import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
  Hr,
} from 'npm:@react-email/components@0.0.22';
import * as React from 'npm:react@18.3.1';

interface ReportEmailProps {
  reportName: string;
  reportType: string;
  generatedAt: string;
  gymName?: string;
  reportData: {
    columns: string[];
    data: any[];
  };
  summary?: {
    totalRecords: number;
    dateRange?: string;
  };
}

export const ReportEmail = ({
  reportName,
  reportType,
  generatedAt,
  gymName = 'Your Gym',
  reportData,
  summary,
}: ReportEmailProps) => {
  const previewText = `${reportName} - Generated ${generatedAt}`;
  
  return (
    <Html>
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>{reportName}</Heading>
          
          <Text style={text}>
            This is your scheduled report from {gymName}.
          </Text>

          <Section style={infoSection}>
            <Text style={infoText}>
              <strong>Report Type:</strong> {reportType}
            </Text>
            <Text style={infoText}>
              <strong>Generated:</strong> {new Date(generatedAt).toLocaleString()}
            </Text>
            {summary && (
              <>
                <Text style={infoText}>
                  <strong>Total Records:</strong> {summary.totalRecords}
                </Text>
                {summary.dateRange && (
                  <Text style={infoText}>
                    <strong>Date Range:</strong> {summary.dateRange}
                  </Text>
                )}
              </>
            )}
          </Section>

          <Hr style={hr} />

          <Section style={reportSection}>
            <Heading style={h2}>Report Summary</Heading>
            
            {reportData.data.length > 0 ? (
              <>
                <Text style={text}>
                  Here's a preview of your report data (first 10 rows):
                </Text>
                
                <table style={table}>
                  <thead>
                    <tr>
                      {reportData.columns.map((column, index) => (
                        <th key={index} style={th}>
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.data.slice(0, 10).map((row, rowIndex) => (
                      <tr key={rowIndex} style={rowIndex % 2 === 0 ? evenRow : oddRow}>
                        {reportData.columns.map((column, colIndex) => (
                          <td key={colIndex} style={td}>
                            {row[column] !== null && row[column] !== undefined 
                              ? String(row[column]) 
                              : '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>

                {reportData.data.length > 10 && (
                  <Text style={moreRecords}>
                    + {reportData.data.length - 10} more records
                  </Text>
                )}
              </>
            ) : (
              <Text style={text}>No data available for this report.</Text>
            )}
          </Section>

          <Hr style={hr} />

          <Text style={footer}>
            This is an automated report from your gym management system.
            <br />
            If you have any questions, please contact your gym administrator.
          </Text>
        </Container>
      </Body>
    </Html>
  );
};

export default ReportEmail;

const main = {
  backgroundColor: '#f6f9fc',
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '20px 0 48px',
  marginBottom: '64px',
  maxWidth: '800px',
};

const h1 = {
  color: '#333',
  fontSize: '28px',
  fontWeight: 'bold',
  margin: '40px 0 20px',
  padding: '0 40px',
};

const h2 = {
  color: '#333',
  fontSize: '20px',
  fontWeight: 'bold',
  margin: '20px 0 15px',
};

const text = {
  color: '#333',
  fontSize: '14px',
  lineHeight: '24px',
  padding: '0 40px',
};

const infoSection = {
  padding: '0 40px',
  marginBottom: '20px',
};

const infoText = {
  color: '#666',
  fontSize: '14px',
  lineHeight: '20px',
  margin: '8px 0',
};

const reportSection = {
  padding: '0 40px',
};

const hr = {
  borderColor: '#e6ebf1',
  margin: '20px 0',
};

const table = {
  width: '100%',
  borderCollapse: 'collapse' as const,
  marginTop: '16px',
  fontSize: '12px',
};

const th = {
  backgroundColor: '#f8f9fa',
  color: '#333',
  fontWeight: 'bold',
  padding: '12px 8px',
  textAlign: 'left' as const,
  borderBottom: '2px solid #dee2e6',
};

const td = {
  padding: '10px 8px',
  borderBottom: '1px solid #e9ecef',
  color: '#495057',
};

const evenRow = {
  backgroundColor: '#ffffff',
};

const oddRow = {
  backgroundColor: '#f8f9fa',
};

const moreRecords = {
  color: '#666',
  fontSize: '13px',
  fontStyle: 'italic',
  marginTop: '12px',
  textAlign: 'center' as const,
};

const footer = {
  color: '#8898aa',
  fontSize: '12px',
  lineHeight: '16px',
  padding: '0 40px',
  marginTop: '32px',
};
