import { router } from 'expo-router';

import { Screen } from '@/components/layout/Screen';
import { Button, Card, EmptyState } from '@/components/ui';

export default function NotFound() {
  return (
    <Screen title="Page not found">
      <Card>
        <EmptyState
          icon="compass-outline"
          title="This page does not exist"
          message="The link may be out of date. Head back to the dashboard to continue."
          action={<Button label="Go to dashboard" onPress={() => router.replace('/')} />}
        />
      </Card>
    </Screen>
  );
}
