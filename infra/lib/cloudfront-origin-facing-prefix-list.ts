import * as cr from 'aws-cdk-lib/custom-resources';
import { Construct } from 'constructs';

const PREFIX_LIST_NAME = 'com.amazonaws.global.cloudfront.origin-facing';
const PREFIX_LIST_ID_PATH = 'PrefixLists.0.PrefixListId';

// Looked up on deploy instead of on synth, so cdk synth needs no AWS credentials.
export class CloudFrontOriginFacingPrefixList extends Construct {
  readonly prefixListId: string;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    const describePrefixList: cr.AwsSdkCall = {
      service: 'EC2',
      action: 'describeManagedPrefixLists',
      parameters: { Filters: [{ Name: 'prefix-list-name', Values: [PREFIX_LIST_NAME] }] },
      physicalResourceId: cr.PhysicalResourceId.fromResponse(PREFIX_LIST_ID_PATH),
      outputPaths: [PREFIX_LIST_ID_PATH],
    };

    const lookup = new cr.AwsCustomResource(this, 'Lookup', {
      onCreate: describePrefixList,
      onUpdate: describePrefixList,
      policy: cr.AwsCustomResourcePolicy.fromSdkCalls({
        resources: cr.AwsCustomResourcePolicy.ANY_RESOURCE,
      }),
      installLatestAwsSdk: false,
    });

    this.prefixListId = lookup.getResponseField(PREFIX_LIST_ID_PATH);
  }
}
