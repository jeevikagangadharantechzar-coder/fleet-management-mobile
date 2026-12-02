import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '../src/auth/AuthContext';
import { Loading } from '../src/components/ui';
import { colors } from '../src/theme';
import { homeFor } from '../src/roles';

// Entry point: send the user to the app or to the login screen.
export default function Index() {
  const { loading, user, can } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.abyss }}>
        <Loading />
      </View>
    );
  }
  // Drivers get the driver app; dispatchers / managers get the dispatch app.
  return <Redirect href={user ? homeFor(can) : '/login'} />;
}
