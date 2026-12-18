import { PartialType } from "@nestjs/swagger";
import { CreateSnippetLinkRuleDto } from "./create-snippet-link-rule.dto";

export class UpdateSnippetLinkRuleDto extends PartialType(
  CreateSnippetLinkRuleDto,
) {}
