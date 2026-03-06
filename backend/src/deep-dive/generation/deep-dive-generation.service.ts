import type { DeepDiveSourceType } from '../dto/open-root-request.dto';
import type { ExplorableTermDto } from '../dto/explorable-term.dto';

export type DeepDiveGenerationRequest = {
  term: string;
  contextText: string;
  sourceType?: DeepDiveSourceType;
  parentTerm?: string;
  courseTitle?: string;
  moduleTitle?: string;
};

export type DeepDiveGenerationResult = {
  title: string;
  shortDefinition: string;
  explanation: string;
  whyItMatters?: string;
  explorableTerms: ExplorableTermDto[];
};

export interface DeepDiveGenerationService {
  generate(input: DeepDiveGenerationRequest): Promise<DeepDiveGenerationResult>;
}

export const DEEP_DIVE_GENERATION_SERVICE = 'DEEP_DIVE_GENERATION_SERVICE';
