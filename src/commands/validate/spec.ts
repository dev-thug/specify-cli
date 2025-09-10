import {Command, Flags} from '@oclif/core'
import chalk from 'chalk'
import ora from 'ora'
import * as fs from 'fs-extra'
import * as path from 'path'

export default class ValidateSpec extends Command {
  static description = 'Validate specification documents for completeness and consistency'
  
  static examples = [
    '<%= config.bin %> <%= command.id %>',
    '<%= config.bin %> <%= command.id %> --file specs/project.md --strict',
  ]

  static flags = {
    file: Flags.string({
      char: 'f',
      description: 'Specific file to validate',
    }),
    strict: Flags.boolean({
      char: 's',
      description: 'Enable strict validation mode',
      default: false,
    }),
    fix: Flags.boolean({
      description: 'Automatically fix issues where possible',
      default: false,
    }),
    format: Flags.string({
      description: 'Output format for validation results',
      options: ['text', 'json', 'markdown'],
      default: 'text',
    }),
  }

  async run(): Promise<void> {
    const {flags} = await this.parse(ValidateSpec)
    
    const spinner = ora('Starting specification validation...').start()
    
    try {
      let filesToValidate: string[] = []
      
      if (flags.file) {
        if (!await fs.pathExists(flags.file)) {
          throw new Error(`File not found: ${flags.file}`)
        }
        filesToValidate = [flags.file]
      } else {
        // Find all specification files
        const specsDir = path.join(process.cwd(), 'specs')
        if (await fs.pathExists(specsDir)) {
          const files = await fs.readdir(specsDir)
          filesToValidate = files
            .filter(file => file.endsWith('.md'))
            .map(file => path.join(specsDir, file))
        }
        
        if (filesToValidate.length === 0) {
          throw new Error('No specification files found to validate')
        }
      }
      
      spinner.text = `Validating ${filesToValidate.length} specification file(s)...`
      
      const validationResults: ValidationResult[] = []
      
      for (const file of filesToValidate) {
        spinner.text = `Validating ${path.basename(file)}...`
        const result = await this.validateFile(file, flags.strict)
        validationResults.push(result)
      }
      
      // Apply fixes if requested
      if (flags.fix) {
        spinner.text = 'Applying automatic fixes...'
        await this.applyFixes(validationResults)
      }
      
      spinner.succeed('Validation completed!')
      
      // Display results
      this.displayResults(validationResults, flags.format)
      
    } catch (error) {
      spinner.fail('Validation failed')
      this.error(`Validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private async validateFile(filePath: string, strict: boolean): Promise<ValidationResult> {
    const content = await fs.readFile(filePath, 'utf8')
    const fileName = path.basename(filePath)
    
    const issues: ValidationIssue[] = []
    const suggestions: string[] = []
    
    // Check for required sections
    const requiredSections = ['# ', '## ']
    if (!requiredSections.some(section => content.includes(section))) {
      issues.push({
        type: 'error',
        category: 'structure',
        message: 'Document lacks proper heading structure',
        line: 1,
        fixable: false,
      })
    }
    
    // Check for empty sections
    const lines = content.split('\n')
    let currentSection = ''
    let sectionEmpty = true
    
    lines.forEach((line, index) => {
      if (line.startsWith('#')) {
        if (currentSection && sectionEmpty) {
          issues.push({
            type: 'warning',
            category: 'content',
            message: `Empty section: ${currentSection}`,
            line: index,
            fixable: false,
          })
        }
        currentSection = line
        sectionEmpty = true
      } else if (line.trim()) {
        sectionEmpty = false
      }
    })
    
    // Check for TODO items
    const todoMatches = content.match(/\[ \]/g)
    if (todoMatches) {
      suggestions.push(`Found ${todoMatches.length} uncompleted checklist items`)
    }
    
    // Strict mode checks
    if (strict) {
      // Check for specific required sections
      const strictSections = ['## Functional Requirements', '## Technical Requirements', '## Success Criteria']
      strictSections.forEach(section => {
        if (!content.includes(section)) {
          issues.push({
            type: 'error',
            category: 'completeness',
            message: `Missing required section: ${section}`,
            line: 0,
            fixable: true,
          })
        }
      })
      
      // Check for acceptance criteria
      if (!content.includes('acceptance criteria') && !content.includes('Acceptance Criteria')) {
        issues.push({
          type: 'warning',
          category: 'completeness',
          message: 'No acceptance criteria found',
          line: 0,
          fixable: false,
        })
      }
    }
    
    return {
      file: fileName,
      path: filePath,
      issues,
      suggestions,
      score: this.calculateScore(issues),
    }
  }

  private calculateScore(issues: ValidationIssue[]): number {
    const errorWeight = 10
    const warningWeight = 5
    const maxScore = 100
    
    const errorCount = issues.filter(i => i.type === 'error').length
    const warningCount = issues.filter(i => i.type === 'warning').length
    
    const deduction = (errorCount * errorWeight) + (warningCount * warningWeight)
    return Math.max(0, maxScore - deduction)
  }

  private async applyFixes(results: ValidationResult[]): Promise<void> {
    for (const result of results) {
      const fixableIssues = result.issues.filter(issue => issue.fixable)
      if (fixableIssues.length === 0) continue
      
      let content = await fs.readFile(result.path, 'utf8')
      
      // Apply fixes for missing sections
      fixableIssues.forEach(issue => {
        if (issue.message.includes('Missing required section')) {
          const section = issue.message.split(': ')[1]
          content += `\n\n${section}\n\n[This section was auto-generated. Please add content.]\n`
        }
      })
      
      await fs.writeFile(result.path, content)
    }
  }

  private displayResults(results: ValidationResult[], format: string): void {
    switch (format) {
      case 'json':
        this.log(JSON.stringify(results, null, 2))
        break
      case 'markdown':
        this.displayMarkdownResults(results)
        break
      default:
        this.displayTextResults(results)
    }
  }

  private displayTextResults(results: ValidationResult[]): void {
    this.log('')
    this.log(chalk.bold('📋 Validation Results'))
    this.log('')
    
    results.forEach(result => {
      const scoreColor = result.score >= 80 ? 'green' : result.score >= 60 ? 'yellow' : 'red'
      
      this.log(chalk.bold(`📄 ${result.file}`))
      this.log(chalk[scoreColor](`   Score: ${result.score}/100`))
      
      if (result.issues.length > 0) {
        this.log(chalk.red(`   Issues: ${result.issues.length}`))
        result.issues.forEach(issue => {
          const icon = issue.type === 'error' ? '❌' : '⚠️'
          this.log(`   ${icon} ${issue.message} (${issue.category})`)
        })
      } else {
        this.log(chalk.green('   ✅ No issues found'))
      }
      
      if (result.suggestions.length > 0) {
        this.log(chalk.blue('   💡 Suggestions:'))
        result.suggestions.forEach(suggestion => {
          this.log(chalk.blue(`      - ${suggestion}`))
        })
      }
      
      this.log('')
    })
    
    // Summary
    const totalScore = results.reduce((sum, r) => sum + r.score, 0) / results.length
    const totalIssues = results.reduce((sum, r) => sum + r.issues.length, 0)
    
    this.log(chalk.bold('📊 Summary'))
    this.log(`   Files validated: ${results.length}`)
    this.log(`   Average score: ${Math.round(totalScore)}/100`)
    this.log(`   Total issues: ${totalIssues}`)
  }

  private displayMarkdownResults(results: ValidationResult[]): void {
    let markdown = '# Specification Validation Report\n\n'
    
    results.forEach(result => {
      markdown += `## ${result.file}\n\n`
      markdown += `**Score:** ${result.score}/100\n\n`
      
      if (result.issues.length > 0) {
        markdown += '### Issues\n\n'
        result.issues.forEach(issue => {
          const icon = issue.type === 'error' ? '❌' : '⚠️'
          markdown += `- ${icon} **${issue.category}**: ${issue.message}\n`
        })
        markdown += '\n'
      }
      
      if (result.suggestions.length > 0) {
        markdown += '### Suggestions\n\n'
        result.suggestions.forEach(suggestion => {
          markdown += `- 💡 ${suggestion}\n`
        })
        markdown += '\n'
      }
    })
    
    this.log(markdown)
  }
}

interface ValidationResult {
  file: string
  path: string
  issues: ValidationIssue[]
  suggestions: string[]
  score: number
}

interface ValidationIssue {
  type: 'error' | 'warning'
  category: string
  message: string
  line: number
  fixable: boolean
}
