
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Clock, Crown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface TrialBannerProps {
  daysLeft: number;
}

export const TrialBanner = ({ daysLeft }: TrialBannerProps) => {
  const navigate = useNavigate();

  const handleUpgrade = () => {
    navigate('/admin/subscribe');
  };

  return (
    <Alert className="mb-6 border-orange-200 bg-orange-50">
      <Crown className="h-4 w-4 text-orange-600" />
      <AlertDescription className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-orange-600" />
          <span className="text-orange-800">
            <strong>Free Trial Active:</strong> {daysLeft} day{daysLeft !== 1 ? 's' : ''} remaining
          </span>
        </div>
        <Button 
          onClick={handleUpgrade}
          size="sm"
          className="bg-orange-600 hover:bg-orange-700"
        >
          Upgrade Now
        </Button>
      </AlertDescription>
    </Alert>
  );
};
