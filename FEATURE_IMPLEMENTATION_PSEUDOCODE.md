# Authentication and Tiered Access - Pseudo Code Implementation

## 1. Authentication Context
```typescript
interface AuthState {
  user: User | null;
  tier: 'demo' | 'standard' | 'pro';
  isAuthenticated: boolean;
  isDemoMode: boolean;
}

class AuthContext {
  // State Management
  private state: AuthState = {
    user: null,
    tier: 'demo',
    isAuthenticated: false,
    isDemoMode: true
  };

  // Authentication Methods
  async signInWithGoogle(): Promise<void> {
    try {
      const googleUser = await firebaseAuth.signInWithPopup(googleProvider);
      this.updateUserState(googleUser, this.determineTier(googleUser));
    } catch (error) {
      this.switchToDemoMode();
    }
  }

  private determineTier(user: User): 'demo' | 'standard' | 'pro' {
    // Logic to determine user tier based on subscription/payment
    // Default to demo if no tier detected
  }

  private updateUserState(user: User, tier: 'demo' | 'standard' | 'pro'): void {
    this.state = {
      user,
      tier,
      isAuthenticated: true,
      isDemoMode: tier === 'demo'
    };
    this.persistUserState();
  }

  private persistUserState(): void {
    localStorage.setItem('userState', JSON.stringify(this.state));
  }
}
```

## 2. Feature Gating Decorator
```typescript
function FeatureGate(feature: 'recording' | 'slides' | 'import') {
  return function(
    target: any, 
    propertyKey: string, 
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = function(...args: any[]) {
      const authContext = this.authContext; // Assume available

      // Demo mode restrictions
      if (authContext.state.isDemoMode) {
        switch(feature) {
          case 'recording':
            if (this.recordingDuration > 10000) {
              this.showDemoLimitModal('recording');
              return;
            }
            break;
          case 'slides':
            if (this.slideCount > 5) {
              this.showDemoLimitModal('slides');
              return;
            }
            break;
          case 'import':
            this.showDemoLimitModal('import');
            return;
        }
      }

      // Execute original method if restrictions pass
      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}
```

## 3. Demo Limit Modal Component
```typescript
interface DemoLimitModalProps {
  feature: 'recording' | 'slides' | 'import';
}

function DemoLimitModal({ feature }: DemoLimitModalProps) {
  const featureDetails = {
    recording: {
      title: 'Recording Limit Reached',
      description: 'Upgrade to record longer sessions',
      currentLimit: '10 seconds',
      upgradeLimit: 'Unlimited'
    },
    slides: {
      title: 'Slide Limit Reached',
      description: 'Upgrade to create more slides',
      currentLimit: '5 slides',
      upgradeLimit: 'Unlimited'
    },
    import: {
      title: 'Import Disabled',
      description: 'Upgrade to import markdown files',
      currentLimit: 'Disabled',
      upgradeLimit: 'Full Import Support'
    }
  };

  return (
    <Modal>
      <h2>{featureDetails[feature].title}</h2>
      <p>{featureDetails[feature].description}</p>
      <UpgradeTiers 
        currentFeature={feature}
        currentLimit={featureDetails[feature].currentLimit}
        upgradeLimit={featureDetails[feature].upgradeLimit}
      />
    </Modal>
  );
}
```

## 4. Upgrade Tiers Component
```typescript
function UpgradeTiers({ currentFeature, currentLimit, upgradeLimit }) {
  const tiers = {
    standard: {
      price: '$9.99/month',
      features: [
        'Unlimited Recording',
        'Unlimited Slides',
        'Full Markdown Import'
      ]
    },
    pro: {
      price: '$19.99/month',
      features: [
        'All Standard Features',
        'OpenAI TTS Integration',
        'Cloud Sync',
        'Priority Support'
      ]
    }
  };

  return (
    <div className="upgrade-tiers">
      {Object.entries(tiers).map(([tier, details]) => (
        <UpgradeTierCard 
          key={tier}
          tier={tier}
          price={details.price}
          features={details.features}
          currentFeature={currentFeature}
        />
      ))}
    </div>
  );
}
```

## 5. Usage Example
```typescript
class RecordingManager {
  @FeatureGate('recording')
  startRecording() {
    // Recording logic
  }

  @FeatureGate('slides')
  addSlide() {
    // Slide addition logic
  }

  @FeatureGate('import')
  importMarkdown() {
    // Import logic
  }
}
```

## Key Design Principles
- Centralized authentication state
- Decorator-based feature gating
- Minimal, informative upgrade paths
- Reactive limitation handling
- Persistent user state management

## Future Considerations
- Implement actual payment integration
- Add more granular feature controls
- Develop comprehensive error handling
- Create analytics for conversion tracking
