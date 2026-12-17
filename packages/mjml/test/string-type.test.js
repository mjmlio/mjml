const chai = require('chai')
const { initializeType } = require('../../mjml-core/lib/types/type')

describe('string type', function () {
  describe('legacy declarations', function () {
    ;['string', 'String', 'STRING', 'string-custom'].forEach((typeConfig) => {
      it(`should accept the existing "${typeConfig}" declaration`, function () {
        const StringType = initializeType(typeConfig)

        chai.expect(new StringType('any value').isValid()).to.equal(true)
      })
    })
  })

  describe('string(max)', function () {
    const StringType = initializeType('string(3)')

    it('should accept strings within the maximum length', function () {
      chai.expect(new StringType('').isValid()).to.equal(true)
      chai.expect(new StringType('abc').isValid()).to.equal(true)
    })

    it('should reject strings over the maximum length', function () {
      const value = new StringType('abcd')

      chai.expect(value.isValid()).to.equal(false)
      chai.expect(value.getErrorMessage()).to.contain('up to 3 characters')
    })
  })

  it('only applies the length bound to an exact string(max) declaration', function () {
    const StringType = initializeType('string(3)custom')

    chai.expect(new StringType('longer than three').isValid()).to.equal(true)
  })
})
