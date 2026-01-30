const User = require('../models/User');

class EmailValidationService {
  constructor() {
    // Personal email domains to block (comprehensive list)
    this.personalDomains = new Set([
      // Gmail variants (Google)
      'gmail.com', 'gmail.co.uk', 'gmail.fr', 'gmail.de', 'gmail.it', 'gmail.es', 'gmail.ca', 'gmail.com.au',
      'gmail.co.in', 'gmail.com.br', 'gmail.co.jp', 'gmail.ru', 'gmail.co.za', 'gmail.com.mx',
      'googlemail.com',
      
      // Yahoo variants
      'yahoo.com', 'yahoo.co.uk', 'yahoo.fr', 'yahoo.de', 'yahoo.it', 'yahoo.es', 'yahoo.ca', 'yahoo.com.au',
      'yahoo.co.in', 'yahoo.com.br', 'yahoo.co.jp', 'yahoo.ru', 'yahoo.co.za', 'yahoo.com.mx',
      'ymail.com', 'rocketmail.com', 'yahoo.in', 'yahoo.com.sg', 'yahoo.com.ar',
      
      // Microsoft/Outlook/Hotmail variants
      'outlook.com', 'outlook.fr', 'outlook.de', 'outlook.co.uk', 'outlook.it', 'outlook.es', 'outlook.com.au',
      'outlook.co.in', 'outlook.com.br', 'outlook.co.jp', 'outlook.ru', 'outlook.co.za', 'outlook.com.ar',
      'hotmail.com', 'hotmail.fr', 'hotmail.de', 'hotmail.co.uk', 'hotmail.it', 'hotmail.es', 'hotmail.com.au',
      'hotmail.co.in', 'hotmail.com.br', 'hotmail.co.jp', 'hotmail.ru', 'hotmail.co.za', 'hotmail.com.ar',
      'live.com', 'live.fr', 'live.de', 'live.co.uk', 'live.it', 'live.es', 'live.com.au',
      'live.co.in', 'live.com.br', 'live.co.jp', 'live.ru', 'live.co.za', 'live.com.ar',
      'msn.com', 'windowslive.com',
      
      // Apple variants
      'icloud.com', 'me.com', 'mac.com', 'cloud.com',
      
      // AOL variants
      'aol.com', 'aol.co.uk', 'aol.fr', 'aol.de', 'aol.ca', 'aol.com.au', 'aim.com',
      
      // German providers
      'web.de', 'gmx.de', 'gmx.com', 'gmx.net', 'gmx.at', 'gmx.ch', 't-online.de', 'freenet.de',
      '1und1.de', '1and1.com', 'arcor.de', 'alice.de',
      
      // French providers
      'free.fr', 'orange.fr', 'laposte.net', 'sfr.fr', 'wanadoo.fr', 'club-internet.fr',
      'cegetel.net', 'tiscali.fr', 'voila.fr', 'neuf.fr', 'aliceadsl.fr',
      
      // Italian providers
      'libero.it', 'virgilio.it', 'alice.it', 'tiscali.it', 'tin.it', 'fastwebnet.it',
      
      // Spanish providers
      'terra.com', 'terra.es', 'ya.com', 'telefonica.net', 'ono.com',
      
      // Russian/Eastern European
      'mail.ru', 'yandex.ru', 'yandex.com', 'rambler.ru', 'bk.ru', 'list.ru',
      'inbox.ru', 'ok.ru', 'bigmir.net', 'ukr.net', 'i.ua', 'meta.ua',
      
      // Asian providers
      '163.com', 'qq.com', 'sina.com', 'sohu.com', 'yeah.net', '126.com', 'foxmail.com',
      'naver.com', 'daum.net', 'hanmail.net', 'nate.com', 'kakao.com',
      'rakuten.ne.jp', 'goo.ne.jp', 'biglobe.ne.jp', 'so-net.ne.jp',
      
      // Indian providers
      'rediffmail.com', 'sify.com', 'in.com', 'indiatimes.com',
      
      // Brazilian providers
      'uol.com.br', 'terra.com.br', 'ig.com.br', 'bol.com.br', 'globo.com', 'r7.com',
      
      // Other international providers
      'mail.com', 'email.com', 'usa.com', 'myself.com', 'post.com', 'europe.com',
      'asia.com', 'london.com', 'berlin.com', 'tokyo.com', 'paris.com',
      
      // Privacy-focused providers (personal use)
      'protonmail.com', 'protonmail.ch', 'pm.me', 'tutanota.com', 'tutanota.de',
      'secure-mail.biz', 'guerrillamail.com', 'cock.li', 'anonaddy.me',
      
      // Other major providers
      'zoho.com', 'fastmail.com', 'fastmail.fm', 'runbox.com', 'hushmail.com',
      'lavabit.com', 'openmailbox.org', 'mailfence.com', 'posteo.de',
      
      // Temporary/disposable email providers
      '10minutemail.com', 'guerrillamail.com', 'tempmail.org', 'temp-mail.org',
      'mailinator.com', 'throwaway.email', '33mail.com', 'getnada.com',
      'maildrop.cc', 'sharklasers.com', 'grr.la', 'guerrillamailblock.com',
      
      // Mobile/ISP providers (personal use)
      'verizon.net', 'comcast.net', 'sbcglobal.net', 'cox.net', 'charter.net',
      'earthlink.net', 'juno.com', 'netzero.net', 'att.net', 'bellsouth.net',
      'rr.com', 'roadrunner.com', 'optonline.net', 'cablevision.com',
      
      // Regional providers
      'telus.net', 'shaw.ca', 'rogers.com', 'sympatico.ca', 'videotron.ca',
      'optusnet.com.au', 'bigpond.com', 'bigpond.net.au', 'tpg.com.au',
      'internode.on.net', 'westnet.com.au', 'iinet.net.au'
    ]);

    // Academic domains to block (as per Mission.md requirements)
    this.academicTlds = new Set([
      '.edu', '.ac.uk', '.edu.au', '.ac.in', '.edu.br',
      '.ac.za', '.edu.cn', '.ac.jp', '.edu.sg', '.ac.nz'
    ]);

    // Temporary email domains to block
    this.temporaryDomains = new Set([
      '10minutemail.com', 'guerrillamail.com', 'tempmail.org',
      'mailinator.com', 'throwaway.email', 'temp-mail.org'
    ]);
  }

  /**
   * Check if domain is academic
   * @param {string} domain - Domain to check
   * @returns {boolean} True if academic domain
   */
  isAcademicDomain(domain) {
    // Check for academic TLDs
    for (const tld of this.academicTlds) {
      if (domain.endsWith(tld)) {
        return true;
      }
    }

    // Check for academic keywords
    const academicPatterns = [
      /university/i,
      /college/i,
      /school/i,
      /\.edu\./i
    ];

    return academicPatterns.some(pattern => pattern.test(domain));
  }

  /**
   * FAST email domain validation - just check blocked domains (no DB lookup)
   * @param {string} email - Email address to validate
   * @returns {Object} Validation result
   */
  validateEmailDomain(email) {
    const normalizedEmail = email.toLowerCase().trim();
    const domain = normalizedEmail.split('@')[1];

    if (!domain) {
      return {
        isValid: false,
        reason: 'Invalid email format',
        domain: null
      };
    }

    // Check if it's a personal domain
    if (this.personalDomains.has(domain)) {
      return {
        isValid: false,
        reason: 'Personal email addresses are not allowed. Please use your professional business email.',
        domain,
        category: 'personal'
      };
    }

    // Check if it's an academic domain
    if (this.isAcademicDomain(domain)) {
      return {
        isValid: false,
        reason: 'Academic email addresses are not allowed. Please use your professional business email.',
        domain,
        category: 'academic'
      };
    }

    // Check if it's a temporary email domain
    if (this.temporaryDomains.has(domain)) {
      return {
        isValid: false,
        reason: 'Temporary email addresses are not allowed.',
        domain,
        category: 'temporary'
      };
    }

    // If it passes all checks, it's valid corporate email
    return {
      isValid: true,
      isCorporate: true,
      domain,
      category: 'corporate',
      corporateIndicators: {
        hasMxRecords: true,
        hasMultipleMxRecords: false,
        isKnownCorporate: false
      },
      confidence: 0.8,
      mxRecords: []
    };
  }

  /**
   * FULL email validation with DB check (used during registration)
   * @param {string} email - Email address to validate
   * @returns {Promise<Object>} Validation result
   */
  async validateEmail(email) {
    try {
      // First check domain only (fast)
      const domainCheck = this.validateEmailDomain(email);
      if (!domainCheck.isValid) {
        return domainCheck;
      }

      // Check if user already exists (only during full validation)
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return {
          isValid: false,
          reason: 'An account with this email already exists.',
          domain: domainCheck.domain,
          step: 'duplicate_check'
        };
      }

      return domainCheck;

    } catch (error) {
      console.error('Email validation error:', error);
      return {
        isValid: false,
        reason: 'Email validation service temporarily unavailable',
        error: error.message,
        step: 'service_error'
      };
    }
  }

  /**
   * Validate email format using regex
   * @param {string} email - Email to validate
   * @returns {boolean} True if valid format
   */
  isValidEmailFormat(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
    return emailRegex.test(email);
  }

  /**
   * Check if email is already registered
   * @param {string} email - Email to check
   * @returns {Promise<boolean>} True if email exists
   */
  async isEmailRegistered(email) {
    try {
      const existingUser = await User.findByEmail(email);
      return !!existingUser;
    } catch (error) {
      console.error('Email registration check error:', error);
      throw new Error('Unable to check email registration status');
    }
  }
}

module.exports = new EmailValidationService();
