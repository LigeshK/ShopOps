# Bootstrap stack (M2-S02): state bucket, GitHub OIDC roles, budget.
# Applied once by Ligesh from his terminal (R3); kept between AWS windows.
# State: local on first apply, then migrated into the bucket (D15, docs/steps/M2-S02.md).

terraform {
  required_version = "~> 1.15"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project   = "shopops"
      Env       = "shared"
      Stack     = "bootstrap"
      ManagedBy = "terraform"
    }
  }
}

variable "region" {
  description = "AWS region for the project."
  type        = string
  default     = "ap-southeast-2"
}

variable "github_repo" {
  description = "GitHub repository allowed to assume the CI roles (owner/name)."
  type        = string
  default     = "LigeshK/ShopOps"
}

variable "alert_email" {
  description = "Email for budget alerts. Set with TF_VAR_alert_email; never committed."
  type        = string
}

variable "budget_usd" {
  description = "Total project budget in USD (about AUD 10, R4)."
  type        = string
  default     = "6.5"
}

data "aws_caller_identity" "current" {}

locals {
  account_id = data.aws_caller_identity.current.account_id
}
