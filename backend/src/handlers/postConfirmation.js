import { CognitoIdentityProviderClient, AdminAddUserToGroupCommand } from '@aws-sdk/client-cognito-identity-provider';
const cognito = new CognitoIdentityProviderClient({});
// Every newly registered user joins Customer ONLY. Agent access is granted
// separately by an admin (scripts/create-agent.sh) — never self-service.
export async function handler(event) {
  await cognito.send(new AdminAddUserToGroupCommand({
    UserPoolId: event.userPoolId, Username: event.userName, GroupName: 'Customer' }));
  return event;
}
