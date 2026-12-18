import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString, IsUrl, MaxLength } from "class-validator";

/** Exactly one of `gitwebUrl` and `content`. */
export class CreateSnippetDto {
  @ApiPropertyOptional({
    description:
      "A git-web link: its commit, or the 30 most recent commits of its branch, are read and saved.",
    example: "https://git-web.example.test/project/commit/?id=abc123",
  })
  @IsOptional()
  @IsUrl({
    require_tld: false,
    protocols: ["http", "https", "git"],
    require_protocol: true,
  })
  gitwebUrl?: string;

  @ApiPropertyOptional({
    description:
      "Pasted text: `git show`, `git log -p`, `git format-patch` or `git diff` output.",
  })
  @IsOptional()
  @IsString()
  @MaxLength(5_000_000)
  content?: string;

  @ApiPropertyOptional({
    description:
      "Title of pasted content, read from its commits. A link takes its commit's title.",
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  title?: string;

  @ApiPropertyOptional({
    description: "Name given by the author, shown instead of the title.",
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  name?: string;

  @ApiPropertyOptional({
    description:
      "Repository of the diff, e.g. `framework/make-pkg`. A link defaults to its project.",
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  repository?: string;

  @ApiPropertyOptional({ description: "Free text shown above the diff." })
  @IsOptional()
  @IsString()
  @MaxLength(20_000)
  description?: string;
}
